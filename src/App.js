import React, { useState } from 'react';
import './App.css';

// ─── NAV COMPONENT ───
function Nav({ page, setPage }) {
  return (
    <nav className="nav">
      <div className="nav-brand" onClick={() => setPage('home')}>
        <span className="nav-logo">+</span> Med<span>Assist</span>
      </div>
      <div className="nav-links">
        <button className={page === 'home' ? 'active' : ''} onClick={() => setPage('home')}>Home</button>
        <button className={page === 'analyze' ? 'active' : ''} onClick={() => setPage('analyze')}>Analyze</button>
        <button className={page === 'architecture' ? 'active' : ''} onClick={() => setPage('architecture')}>Architecture</button>
      </div>
    </nav>
  );
}

// ─── HOME / LANDING PAGE ───
function HomePage({ setPage }) {
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-badge">AI-Powered Health Assistant</div>
        <h1>Smarter symptom<br/>analysis, <span className="hero-accent">instantly</span></h1>
        <p className="hero-sub">
          Describe how you feel in plain language. MedAssist uses Claude AI to analyze your symptoms,
          recommend OTC products and supplements from a real product database, and tell you when to see a doctor.
        </p>
        <div className="hero-actions">
          <button className="btn-primary" onClick={() => setPage('analyze')}>
            Start Analysis →
          </button>
          <button className="btn-secondary" onClick={() => setPage('architecture')}>
            View Architecture
          </button>
        </div>
      </section>

      <section className="features">
        <div className="feature-card">
          <div className="feature-icon">🧠</div>
          <h3>Claude-Powered Reasoning</h3>
          <p>Structured health analysis using Anthropic's Claude API with custom system prompts that return condition, severity, and product category recommendations.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">💊</div>
          <h3>Real Product Database</h3>
          <p>24 verified OTC medications and supplements stored in DynamoDB, matched to your symptoms through Claude's category-based recommendations.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">💬</div>
          <h3>Conversational Follow-ups</h3>
          <p>Claude asks one clarifying question per response to refine its analysis. Conversation history is maintained for context-aware recommendations.</p>
        </div>
      </section>

      <section className="tech-stack">
        <h2>Built With</h2>
        <div className="tech-grid">
          <div className="tech-item">
            <div className="tech-label">Frontend</div>
            <div className="tech-value">React</div>
            <div className="tech-detail">Hosted on S3</div>
          </div>
          <div className="tech-item">
            <div className="tech-label">API</div>
            <div className="tech-value">API Gateway</div>
            <div className="tech-detail">Public HTTP endpoint</div>
          </div>
          <div className="tech-item">
            <div className="tech-label">Backend</div>
            <div className="tech-value">Lambda</div>
            <div className="tech-detail">Python runtime</div>
          </div>
          <div className="tech-item">
            <div className="tech-label">AI Engine</div>
            <div className="tech-value">Claude API</div>
            <div className="tech-detail">Structured JSON output</div>
          </div>
          <div className="tech-item">
            <div className="tech-label">Database</div>
            <div className="tech-value">DynamoDB</div>
            <div className="tech-detail">24 real products</div>
          </div>
          <div className="tech-item">
            <div className="tech-label">Monitoring</div>
            <div className="tech-value">CloudWatch</div>
            <div className="tech-detail">Dashboard + SNS alerts</div>
          </div>
        </div>
      </section>

      <section className="disclaimer-section">
        <p>⚠️ MedAssist is a portfolio project and does not provide medical advice. Always consult a healthcare professional for medical concerns.</p>
      </section>
    </div>
  );
}

// ─── ARCHITECTURE PAGE ───
function ArchitecturePage() {
  return (
    <div className="arch-page">
      <h1>System Architecture</h1>
      <p className="arch-subtitle">How MedAssist processes a symptom query end-to-end</p>

      <div className="arch-flow">
        <div className="arch-step">
          <div className="arch-num">1</div>
          <div className="arch-box arch-frontend">
            <h3>React Frontend</h3>
            <p>User describes symptoms in natural language. Conversation history stored in useState as an array. Only Claude responses (not product data) are kept in history to prevent context bloat.</p>
            <div className="arch-tag">S3 Static Hosting</div>
          </div>
        </div>

        <div className="arch-arrow">↓</div>

        <div className="arch-step">
          <div className="arch-num">2</div>
          <div className="arch-box arch-api">
            <h3>API Gateway</h3>
            <p>Public HTTP endpoint receives POST requests with the full message history. Handles CORS and routes to Lambda.</p>
            <div className="arch-tag">bxip1rz4rh.execute-api.us-east-2</div>
          </div>
        </div>

        <div className="arch-arrow">↓</div>

        <div className="arch-step">
          <div className="arch-num">3</div>
          <div className="arch-box arch-lambda">
            <h3>Lambda Function</h3>
            <p>Python function that orchestrates the entire flow. Sends conversation to Claude with a structured system prompt, parses the JSON response, then queries DynamoDB for matching products.</p>
            <div className="arch-tag">medassist-api · Python 3.x</div>
          </div>
        </div>

        <div className="arch-arrow split-arrow">
          <span>↙</span>
          <span>↘</span>
        </div>

        <div className="arch-split">
          <div className="arch-step">
            <div className="arch-num">4a</div>
            <div className="arch-box arch-claude">
              <h3>Claude API</h3>
              <p>Returns structured JSON: condition, severity, explanation, product categories, follow-up question, and when-to-see-doctor guidance. Categories drive the DynamoDB lookup.</p>
              <div className="arch-tag">Anthropic · Structured Output</div>
            </div>
          </div>

          <div className="arch-step">
            <div className="arch-num">4b</div>
            <div className="arch-box arch-dynamo">
              <h3>DynamoDB</h3>
              <p>Product table with 24 OTC medications and supplements. Queried by category (e.g., "pain_relief", "immune_support") based on Claude's recommendations.</p>
              <div className="arch-tag">medassist-products · category-index</div>
            </div>
          </div>
        </div>

        <div className="arch-arrow">↓</div>

        <div className="arch-step">
          <div className="arch-num">5</div>
          <div className="arch-box arch-response">
            <h3>Combined Response</h3>
            <p>Lambda merges Claude's analysis with matched DynamoDB products and returns a single JSON payload: condition + severity + products + supplements + guidance.</p>
            <div className="arch-tag">JSON → React State → UI</div>
          </div>
        </div>
      </div>

      <div className="arch-decisions">
        <h2>Key Design Decisions</h2>
        <div className="decision-grid">
          <div className="decision-card">
            <h4>Category-Based Product Lookup</h4>
            <p>Claude returns product categories, not specific product names. This decouples the AI logic from the product catalog — I can update products in DynamoDB without changing any prompts.</p>
          </div>
          <div className="decision-card">
            <h4>Selective History Storage</h4>
            <p>Only Claude's reasoning (not DynamoDB product data) is stored in conversation history. This prevents context window bloat while maintaining conversational continuity.</p>
          </div>
          <div className="decision-card">
            <h4>Structured JSON Output</h4>
            <p>Claude's system prompt enforces a strict JSON schema for every response. This makes the output predictable and parseable — critical for driving UI rendering and database queries.</p>
          </div>
          <div className="decision-card">
            <h4>One Clarifying Question Per Turn</h4>
            <p>The system prompt instructs Claude to ask exactly one follow-up question per response. This improves analysis accuracy without overwhelming the user.</p>
          </div>
        </div>
      </div>

      <div className="arch-monitoring">
        <h2>Monitoring & Alerts</h2>
        <p>CloudWatch dashboard tracks API latency, error rates, and invocation counts. An SNS topic (medassist-alerts) sends email notifications on every query for real-time observability.</p>
      </div>
    </div>
  );
}

// ─── ANALYZE PAGE (your existing functionality) ───
function AnalyzePage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const newMessages = [...messages, { role: "user", content: question }];
    setMessages(newMessages);

    try {
      const response = await fetch(
        'https://bxip1rz4rh.execute-api.us-east-2.amazonaws.com/medassist-api',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: newMessages })
        }
      );
      const data = await response.json();
      setResult(data);
      const { otc_products, supplements, ...claudeResponse } = data;
      setMessages([...newMessages, { role: "assistant", content: JSON.stringify(claudeResponse) }]);
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
    setQuestion('');
  };

  const startNewConsultation = () => {
    setMessages([]);
    setResult(null);
    setQuestion('');
    setError(null);
  };

  return (
    <div className="analyze-page">
      <div className="analyze-header">
        <h1>Symptom Analysis</h1>
        <p>Describe what you're experiencing and get AI-powered health recommendations.</p>
        {messages.length > 0 && (
          <button className="btn-reset" onClick={startNewConsultation}>New Consultation</button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="analyze-form">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={messages.length === 0
            ? "What's going on? (e.g., I've had a sore throat and mild fever for two days...)"
            : "Answer the follow-up or ask your own question..."
          }
          rows={3}
        />
        {result && result.follow_up_question && (
          <div className="follow-up-inline">
            💡 {result.follow_up_question}
          </div>
        )}
        <button type="submit" className="btn-primary" disabled={loading || !question.trim()}>
          {loading ? 'Analyzing...' : messages.length === 0 ? 'Get Recommendations' : 'Send Follow-up'}
        </button>
      </form>

      {loading && (
        <div className="loader">
          <div className="pulse"></div>
          <p>{messages.length === 0 ? 'Analyzing your symptoms...' : 'Updating recommendations...'}</p>
        </div>
      )}

      {error && <div className="error-msg">{error}</div>}

      {result && (
        <div className="results">
          <div className="card condition-card">
            <div className="condition-top">
              <h2>{result.condition}</h2>
              <span className={`severity-badge ${result.severity}`}>
                {result.severity === 'see_doctor' ? 'See a Doctor' : result.severity}
              </span>
            </div>
            <p>{result.explanation}</p>
          </div>

          <div className="products-grid">
            <div className="card products-card">
              <h3>💊 OTC Products</h3>
              <ul>
                {result.otc_products && result.otc_products.map((product, i) => (
                  <li key={i}>
                    <div className="product-header">
                      <div className="product-name">{product.name}</div>
                      <div className="product-price">{product.price}</div>
                    </div>
                    <div className="product-ingredient">{product.active_ingredient}</div>
                    <div className="product-explanation">{product.how_it_helps}</div>
                    {product.url && (
                      <a href={product.url} target="_blank" rel="noopener noreferrer" className="product-link">
                        View on Amazon →
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card products-card">
              <h3>🌿 Supplements</h3>
              <ul>
                {result.supplements && result.supplements.map((supp, i) => (
                  <li key={i}>
                    <div className="product-header">
                      <div className="product-name">{supp.name}</div>
                      <div className="product-price">{supp.price}</div>
                    </div>
                    <div className="product-ingredient">{supp.active_ingredient}</div>
                    <div className="product-explanation">{supp.how_it_helps}</div>
                    {supp.url && (
                      <a href={supp.url} target="_blank" rel="noopener noreferrer" className="product-link">
                        View on Amazon →
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card warning-card">
            <h3>⚠️ When to See a Doctor</h3>
            <p>{result.when_to_see_doctor}</p>
          </div>

          <div className="disclaimer-bar">
            {result.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ───
function App() {
  const [page, setPage] = useState('home');

  return (
    <div className="App">
      <Nav page={page} setPage={setPage} />
      <main>
        {page === 'home' && <HomePage setPage={setPage} />}
        {page === 'analyze' && <AnalyzePage />}
        {page === 'architecture' && <ArchitecturePage />}
      </main>
      <footer className="app-footer">
        <p>MedAssist — Built by Sarah Belal · React · AWS Lambda · Claude API · DynamoDB</p>
      </footer>
    </div>
  );
}

export default App;
