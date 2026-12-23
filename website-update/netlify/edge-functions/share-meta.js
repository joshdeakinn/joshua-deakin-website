// Gives each case study its own title, description and share image in the served HTML,
// because LinkedIn and similar scrapers don't run the page's JavaScript.
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default async (request, context) => {
  const response = await context.next();
  if (!response.ok || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  let html = await response.text();
  const id = new URL(request.url).pathname.replace(/\//g, '');
  const json = html.match(/id="page-meta">([\s\S]*?)<\/script>/);
  const meta = json && JSON.parse(json[1])[id];
  if (meta) {
    const site = 'https://www.joshuadeakin.co.uk/';
    const title = esc(meta.title), desc = esc(meta.desc), image = `${site}share-${id}.jpg`;
    const set = (attr, value) => { html = html.replace(new RegExp(`(<meta ${attr} content=")[^"]*`), (_, start) => start + value); };
    html = html.replace(/<title>[^<]*/, () => '<title>' + title)
      .replace(/(<link rel="canonical" href=")[^"]*/, (_, start) => start + site + id);
    set('name="description"', desc);
    set('property="og:title"', title);
    set('property="og:description"', desc);
    set('property="og:url"', site + id);
    set('property="og:image"', image);
    set('property="og:image:alt"', title);
    set('name="twitter:title"', title);
    set('name="twitter:description"', desc);
    set('name="twitter:image"', image);
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(html, { status: response.status, headers });
};

export const config = {
  path: ['/apmp', '/bpc', '/ai', '/murrays', '/applewise', '/freshbite', '/nishikigoi', '/rizen', '/midgard'],
  onError: 'bypass', // if this ever fails, the normal page is served
};
