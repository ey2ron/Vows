import collections from '../config/collections.json'
import { siteUrl, type Category } from '../config/links'
import { Arrow, Brand } from './Brand'
import './teaser.css'

export function ComingSoon({ category }: { category: Category }) {
  const { title, description, ink, paper } = collections[category]
  return (
    <div className="teaser" style={{ color: ink, background: paper }}>
      <header>
        <Brand />
      </header>
      <main>
        <div className="portrait">
          <img src={`/assets/${category}-1280.webp`} width="1280" height="853" alt="" />
        </div>
        <div>
          <p className="kicker">Coming soon</p>
          <h1>{title}</h1>
          <p className="story">{description}</p>
          <a className="action" href={siteUrl() + '#collections'} style={{ background: ink }}>
            <Arrow direction="left" /> Back to all collections
          </a>
        </div>
      </main>
    </div>
  )
}
