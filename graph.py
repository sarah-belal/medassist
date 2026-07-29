import json
import time
from typing import Dict, List, Optional, TypedDict

import anthropic
import boto3
from langgraph.graph import END, START, StateGraph

client = anthropic.Anthropic()
dynamodb = boto3.resource('dynamodb', region_name='us-east-2')
cloudwatch = boto3.client('cloudwatch', region_name='us-east-2')
sns = boto3.client('sns', region_name='us-east-2')
table = dynamodb.Table('medassist-products')
SNS_TOPIC_ARN = 'arn:aws:sns:us-east-2:516217483779:medassist-alerts'

SYSTEM_PROMPT = """
You are a medical assistant having a short conversation with a user about their symptoms. You will see the full conversation so far. Respond only in JSON in this exact format:
{
    "needs_clarification": true or false,
    "follow_up_question": "one clarifying question, or null if needs_clarification is false",
    "condition": "name of the likely condition, or empty string if there's not yet enough information",
    "explanation": "plain language explanation",
    "severity": "mild, moderate, or see_doctor",
    "categories": ["category1", "category2"],
    "supplement_categories": ["supplement_category1", "supplement_category2"],
    "when_to_see_doctor": "describe warning signs",
    "disclaimer": "a standard medical disclaimer"
}

Set needs_clarification to true whenever a follow-up question would meaningfully improve your assessment, and ask exactly one focused follow_up_question. This is independent of whether you can already make a recommendation: if the user has given more than a bare statement like "I'm sick" or "I don't feel good" -- i.e. there's enough detail to name a likely condition and severity -- fill in condition, severity, categories, and supplement_categories with your best assessment even while you ask the follow_up_question. Only leave those fields empty (condition "", severity null, categories/supplement_categories []) when there is truly not enough information yet to say anything useful. Otherwise set needs_clarification to false and follow_up_question to null.

If severity is see_doctor, still provide categories and supplement_categories for symptom relief in the meantime, alongside when_to_see_doctor guidance -- a doctor referral doesn't mean withholding OTC guidance.

For categories and supplement_categories, use ONLY from this list:
OTC categories: pain_relief, allergy, skin_rash, cold_flu, digestive
Supplement categories: supplement_immune, supplement_skin, supplement_pain, supplement_digestive

Pick the 1-2 most relevant categories for the condition.

rules:
never recommend prescription medication.
If the symptoms sound serious, set severity to see_doctor.
IMPORTANT: Return ONLY raw JSON. No markdown code blocks or backticks."""

RESPONSE_KEYS = [
    "condition",
    "explanation",
    "severity",
    "categories",
    "supplement_categories",
    "when_to_see_doctor",
    "disclaimer",
    "otc_products",
    "supplements",
    "follow_up_question",
]


class GraphState(TypedDict, total=False):
    messages: List[dict]
    parse_error: Optional[dict]
    duration_ms: float
    needs_clarification: bool
    follow_up_question: Optional[str]
    condition: str
    explanation: str
    severity: Optional[str]
    categories: List[str]
    supplement_categories: List[str]
    when_to_see_doctor: str
    disclaimer: str
    otc_products: List[dict]
    supplements: List[dict]


def send_metrics(condition, severity, duration_ms):
    try:
        cloudwatch.put_metric_data(
            Namespace='MedAssist',
            MetricData=[
                {
                    'MetricName': 'QueryCount',
                    'Value': 1,
                    'Unit': 'Count'
                },
                {
                    'MetricName': 'ResponseTime',
                    'Value': duration_ms,
                    'Unit': 'Milliseconds'
                },
                {
                    'MetricName': 'SeverityCount',
                    'Dimensions': [{'Name': 'Severity', 'Value': severity}],
                    'Value': 1,
                    'Unit': 'Count'
                },
                {
                    'MetricName': 'ConditionCount',
                    'Dimensions': [{'Name': 'Condition', 'Value': condition[:50]}],
                    'Value': 1,
                    'Unit': 'Count'
                }
            ]
        )
    except Exception as e:
        print(f"Metrics error: {str(e)}")


def send_notification(question, condition, severity):
    try:
        message = f"""New MedAssist Query!

Symptom: {question}
Condition: {condition}
Severity: {severity}
"""
        sns.publish(
            TopicArn=SNS_TOPIC_ARN,
            Subject=f"MedAssist - {condition} ({severity})",
            Message=message
        )
    except Exception as e:
        print(f"SNS error: {str(e)}")


def get_products_from_db(categories):
    products = []
    for category in categories:
        try:
            response = table.query(
                KeyConditionExpression=boto3.dynamodb.conditions.Key('category').eq(category)
            )
            products.extend(response.get('Items', []))
        except Exception as e:
            print(f"Error querying category {category}: {str(e)}")
    return products


def classify(state: GraphState) -> GraphState:
    start_time = time.time()

    response = client.messages.create(
        model="claude-sonnet-5",
        max_tokens=1024,
        thinking={"type": "disabled"},
        system=SYSTEM_PROMPT,
        messages=state["messages"],
    )
    result_text = next(block.text for block in response.content if block.type == "text")
    result_text = result_text.strip()
    if result_text.startswith("```"):
        result_text = result_text.split("\n", 1)[1]
    if result_text.endswith("```"):
        result_text = result_text.rsplit("```", 1)[0]
    result_text = result_text.strip()

    duration_ms = (time.time() - start_time) * 1000

    try:
        parsed = json.loads(result_text)
    except json.JSONDecodeError:
        return {
            **state,
            "parse_error": {"error": "Failed to parse response", "raw": result_text},
        }

    return {
        **state,
        "parse_error": None,
        "duration_ms": duration_ms,
        "needs_clarification": parsed.get("needs_clarification", False),
        "follow_up_question": parsed.get("follow_up_question"),
        "condition": parsed.get("condition", "unknown"),
        "explanation": parsed.get("explanation", ""),
        "severity": parsed.get("severity"),
        "categories": parsed.get("categories", []),
        "supplement_categories": parsed.get("supplement_categories", []),
        "when_to_see_doctor": parsed.get("when_to_see_doctor", ""),
        "disclaimer": parsed.get("disclaimer", ""),
        "otc_products": [],
        "supplements": [],
    }


def route_after_classify(state: GraphState) -> str:
    if state.get("parse_error"):
        return "parse_error"
    return "product_lookup"


def product_lookup(state: GraphState) -> GraphState:
    return {
        **state,
        "otc_products": get_products_from_db(state["categories"]),
        "supplements": get_products_from_db(state["supplement_categories"]),
    }


def finalize(state: GraphState) -> GraphState:
    condition = state.get("condition", "unknown")
    severity = state.get("severity") or "unknown"
    send_metrics(condition, severity, state.get("duration_ms", 0))

    latest_user_message = state["messages"][-1]["content"] if state["messages"] else ""
    send_notification(latest_user_message, condition, severity)

    return state


def shape_response(state: GraphState) -> Dict:
    if state.get("parse_error"):
        return state["parse_error"]
    return {key: state.get(key) for key in RESPONSE_KEYS}


def build_graph():
    graph = StateGraph(GraphState)
    graph.add_node("classify", classify)
    graph.add_node("product_lookup", product_lookup)
    graph.add_node("finalize", finalize)

    graph.add_edge(START, "classify")
    graph.add_conditional_edges(
        "classify",
        route_after_classify,
        {
            "parse_error": END,
            "product_lookup": "product_lookup",
        },
    )
    graph.add_edge("product_lookup", "finalize")
    graph.add_edge("finalize", END)

    return graph.compile()
