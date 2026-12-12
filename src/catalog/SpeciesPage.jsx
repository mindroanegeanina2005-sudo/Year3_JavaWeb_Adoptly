// src/catalog/SpeciesPage.jsx
// Route: /species. General educational guide for pet species (accessible to guests & adopters).

import { Link } from 'react-router-dom'
import { SPECIES } from '../shared/speciesInfo'
import './species.css'

export default function SpeciesPage() {
  return (
    <section className="species-page">
      <header className="species-header">
        <h1>Pet Species Guide</h1>
        <p>
          Learn about the temperament, daily routines, and care requirements of different animals
          before adopting or taking our compatibility quiz.
        </p>
      </header>

      <div className="species-grid">
        {SPECIES.map((item) => (
          <article key={item.value} id={item.value} className="species-card">
            <div className="species-card-top">
              <h2>{item.label}</h2>
              <span className="species-scientific">{item.scientificName}</span>
            </div>

            <p className="species-summary">{item.summary}</p>

            <dl className="species-details">
              <div>
                <dt>Best suited for</dt>
                <dd>{item.idealFor}</dd>
              </div>
              <div>
                <dt>Everyday care</dt>
                <dd>{item.careNeeds}</dd>
              </div>
            </dl>

            <Link to={`/pets?species=${item.value}`} className="species-link">
              Browse available {item.label.toLowerCase()}s →
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}