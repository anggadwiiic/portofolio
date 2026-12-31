import { prerender } from 'react-dom/static'
import App from './App.jsx'

async function html(element) {
  const { prelude } = await prerender(element)
  return new Response(prelude).text()
}

export async function render(template, { title, description, canonical, data }) {
  const metadata = await html(
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {canonical && <link rel="canonical" href={canonical} />}
      {canonical && <meta property="og:url" content={canonical} />}
    </>,
  )
  const body = await html(<App page={data} />)
  const payload = JSON.stringify(data).replaceAll('<', '\\u003c')
  return template
    .replace('</head>', () => metadata + '</head>')
    .replace('<div id="root"></div>', () =>
      '<div id="root">' + body + '</div><script id="page" type="application/json">' + payload + '</script>')
}
