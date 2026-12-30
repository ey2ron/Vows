import { useLayoutEffect } from 'react'
import { Brand, Arrow } from '@shared/components/Brand'
import collections from '@shared/config/collections.json'
import { siteUrl, type Category } from '@shared/config/links'
import './styles.css'

const steps = [
  ['Discover', 'Browse a collection and open a sample to see what your guests will experience.'],
  ['Personalize', 'Share your favorite design, event details and photos so we can make it yours.'],
  ['Share', 'Send your guests a single link to open their invitation on a phone or computer.'],
]

function Collection({ id }: { id: Category }) {
  const { title, available } = collections[id]
  return (
    <a className="collection" href={siteUrl(id)}>
      <div className="scene">
        <img
          src={`/assets/${id}-840.webp`}
          srcSet={`/assets/${id}-480.webp 480w, /assets/${id}-840.webp 840w`}
          sizes="(max-width: 600px) 90vw, (max-width: 940px) 43vw, (max-width: 1614px) 28vw, 460px"
          width="840"
          height="560"
          loading="lazy"
          alt=""
        />
        {!available && <span>Coming soon</span>}
      </div>
      <div className="caption">
        <h3>{title}</h3>
        <span>
          {available && 'Explore'}
          <Arrow direction="diagonal" />
        </span>
      </div>
    </a>
  )
}

export function App() {
  useLayoutEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <>
      <header className="top" id="top">
        <Brand />
        <nav aria-label="Main">
          <a href="#collections">Collections</a>
          <a href="#how-it-works">How it works</a>
        </nav>
      </header>
      <main>
        <section className="intro" aria-labelledby="headline">
          <img
            className="stationery"
            src="/assets/hero-2060.webp"
            srcSet="/assets/hero-1160.webp 1160w, /assets/hero-2060.webp 2060w"
            sizes="(max-width: 700px) 175vw, 100vw"
            alt=""
            fetchPriority="high"
          />
          <div className="intro-copy">
            <h1 id="headline">
              A moment
              <br />
              worth <em>sharing.</em>
            </h1>
            <p>Digital invitations for every occasion.</p>
            <a className="action" href="#collections">
              Explore collections <Arrow direction="down" />
            </a>
          </div>
        </section>
        <section id="collections" aria-labelledby="collection-heading">
          <h2 id="collection-heading">Our Collections</h2>
          <div className="grid">
            {(Object.keys(collections) as Category[]).map((id) => (
              <Collection id={id} key={id} />
            ))}
          </div>
        </section>
        <section id="how-it-works" aria-labelledby="steps-heading">
          <h2 id="steps-heading">How it works</h2>
          <ol>
            {steps.map(([title, body], index) => (
              <li key={title}>
                <span className="kicker">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer>
        <Brand />
        <a href="#top">
          Back to top <Arrow direction="up" />
        </a>
      </footer>
    </>
  )
}
