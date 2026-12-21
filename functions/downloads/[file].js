const releases = new Set(['Papertrail-5.1.exe', 'Papertrail-5.1-Source.zip']);
export async function onRequest({request, env, params}) {
  if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed', {status:405,headers:{Allow:'GET, HEAD'}});
  const name = params.file;
  if (!releases.has(name)) return new Response('Not found', {status:404});
  if (!env.RELEASES) return new Response('Downloads have not been configured', {status:503});
  const object = request.method === 'HEAD' ? await env.RELEASES.head(name) : await env.RELEASES.get(name);
  if (!object) return new Response('Release not available', {status:404});
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', name.endsWith('.exe') ? 'application/octet-stream' : 'application/zip');
  headers.set('Content-Disposition', 'attachment; filename="' + name + '"');
  headers.set('Content-Length', String(object.size));
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=3600');
  return new Response(request.method === 'HEAD' ? null : object.body, {headers});
}
