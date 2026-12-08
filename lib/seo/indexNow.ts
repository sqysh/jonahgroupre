import { SITE_URL } from '@/lib/schema/eileen'

// IndexNow tells Bing (which ChatGPT search relies on) about changed URLs right away
// instead of waiting for a recrawl. The key file is public/9e7b3395354f65b1410f637ad2c77e55.txt.
const INDEXNOW_KEY = '9e7b3395354f65b1410f637ad2c77e55'

export async function submitToIndexNow(urls: string[]): Promise<boolean> {
  if (urls.length === 0 || process.env.VERCEL_ENV !== 'production') return false

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urls.slice(0, 10_000)
    })
  })

  return res.ok
}
