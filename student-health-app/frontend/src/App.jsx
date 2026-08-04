import { useState } from 'react'
import './App.css'

const API_URL = 'http://127.0.0.1:5001/api/predict'

const DEFAULTS = {
  sleep_duration: 7.0,
  heart_rate: 75,
  bmi: 23.0,
  calorie_expenditure: 2200,
  step_count: 8000,
  exercise_duration: 35,
  water_intake: 2.0,
  stress_level: 'medium',
  sleep_quality: 'average',
  physical_activity_level: 'moderate',
  diet_type: 'balanced',
  smoking_alcohol: 'no',
  gender: 'female',
}

const NUMERIC_FIELDS = [
  { name: 'sleep_duration', label: 'Sleep duration', hint: '3–10 hrs', step: 0.01, min: 3, max: 10 },
  { name: 'heart_rate', label: 'Heart rate', hint: '50–108 bpm', step: 0.1, min: 50, max: 108 },
  { name: 'bmi', label: 'BMI', hint: '16–35', step: 0.01, min: 16, max: 35 },
  { name: 'calorie_expenditure', label: 'Calorie expenditure', hint: '1200–3580 kcal', step: 1, min: 1200, max: 3580 },
  { name: 'step_count', label: 'Step count', hint: '1000–15000', step: 1, min: 1000, max: 15000 },
  { name: 'exercise_duration', label: 'Exercise duration', hint: '0–100 min', step: 0.1, min: 0, max: 100 },
  { name: 'water_intake', label: 'Water intake', hint: '0.5–4.7 L', step: 0.01, min: 0.5, max: 4.7 },
]

const SELECT_FIELDS = [
  { name: 'stress_level', label: 'Stress level', options: ['low', 'medium', 'high'] },
  { name: 'sleep_quality', label: 'Sleep quality', options: ['poor', 'average', 'good'] },
  { name: 'physical_activity_level', label: 'Physical activity level', options: ['sedentary', 'moderate', 'active'] },
  { name: 'diet_type', label: 'Diet type', options: ['balanced', 'non-veg', 'veg'] },
  { name: 'smoking_alcohol', label: 'Smoking / alcohol', options: ['no', 'occasional', 'yes'] },
  { name: 'gender', label: 'Gender', options: ['female', 'male', 'other'] },
]

const LABEL_ORDER = ['fit', 'unhealthy', 'at-risk']

export default function App() {
  const [values, setValues] = useState(DEFAULTS)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  function handleChange(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Prediction failed')
      setResult(data)
    } catch (err) {
      setError(err.message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="wrap">
      <header className="page-head">
        <div className="eyebrow">CIS 6005 &middot; Computational Intelligence</div>
        <h1>Student Health Risk Predictor</h1>
        <p className="sub">
          Enter a student&rsquo;s lifestyle and vitals to estimate their health risk
          category &mdash; fit, unhealthy, or at&#8209;risk &mdash; using the trained
          XGBoost model.
        </p>
      </header>

      <div className="grid">
        <form className="card" onSubmit={handleSubmit}>
          <fieldset>
            <legend>Vitals & activity</legend>
            <div className="field-row">
              {NUMERIC_FIELDS.map((f) => (
                <div key={f.name}>
                  <label>
                    {f.label} <span className="hint">({f.hint})</span>
                  </label>
                  <input
                    type="number"
                    step={f.step}
                    min={f.min}
                    max={f.max}
                    required
                    value={values[f.name]}
                    onChange={(e) => handleChange(f.name, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Lifestyle</legend>
            <div className="field-row">
              {SELECT_FIELDS.map((f) => (
                <div key={f.name}>
                  <label>{f.label}</label>
                  <select
                    value={values[f.name]}
                    onChange={(e) => handleChange(f.name, e.target.value)}
                  >
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </fieldset>

          <button type="submit" disabled={loading}>
            {loading ? 'Predicting…' : 'Predict health risk'}
          </button>

          {error && <p className="error-msg">{error}</p>}
        </form>

        <div className="card result-card">
          <div className="verdict-label">Model prediction</div>

          {result ? (
            <>
              <div className={`verdict ${result.label}`}>{result.label}</div>

              <div className="meter">
                {LABEL_ORDER.map((label) => (
                  <div
                    key={label}
                    className={`seg ${label}`}
                    style={{ width: `${result.probabilities[label]}%` }}
                  >
                    {result.probabilities[label] >= 8 ? `${result.probabilities[label]}%` : ''}
                  </div>
                ))}
              </div>

              <div className="legend-row">
                <span><span className="dot" style={{ background: 'var(--fit)' }}></span>fit</span>
                <span><span className="dot" style={{ background: 'var(--unhealthy)' }}></span>unhealthy</span>
                <span><span className="dot" style={{ background: 'var(--atrisk)' }}></span>at-risk</span>
              </div>

              <footer className="note">Balanced accuracy on the held-out validation set: ~90.9% (XGBoost).</footer>
            </>
          ) : (
            <div className="placeholder">
              Fill in the form and press <strong>Predict health risk</strong> to see the
              model&rsquo;s classification and its confidence across all three categories here.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
