// WebStrike2 on Cloudflare Workers + Durable Objects (one Room object per arena, WebSocket Hibernation)
const CORS={'Access-Control-Allow-Origin':'*'};
export default{async fetch(req,env){const u=new URL(req.url);
 if(u.pathname==='/stats'){const c=await Promise.all(['hall','lego'].map(async a=>+(await(await env.ROOM.get(env.ROOM.idFromName(a)).fetch('https://room/count')).text())));
  return Response.json({hall:c[0],lego:c[1],total:c[0]+c[1]},{headers:CORS})}
 if(req.headers.get('Upgrade')==='websocket'){const a=u.searchParams.get('a')==='lego'?'lego':'hall';return env.ROOM.get(env.ROOM.idFromName(a)).fetch(req)}
 return new Response('WebStrike2 server OK',{headers:CORS})}};
export class Room{constructor(ctx){this.ctx=ctx}
 users(){return this.ctx.getWebSockets().filter(w=>w.readyState===1).map(w=>({w,u:w.deserializeAttachment()})).filter(x=>x.u&&x.u.id)}
 roster(){const n={},s={};for(const{u}of this.users()){n[u.id]=u.n;s[u.id]={k:u.k,d:u.d}}return{n,s}}
 cast(m,ex){const d=JSON.stringify(m);for(const{w}of this.users())if(w!==ex)try{w.send(d)}catch(e){}}
 async fetch(req){if(new URL(req.url).pathname==='/count')return new Response(String(this.users().length));
  const p=new WebSocketPair();this.ctx.acceptWebSocket(p[1]);return new Response(null,{status:101,webSocket:p[0]})}
 webSocketMessage(ws,raw){let m;try{m=JSON.parse(raw)}catch(e){return}let u=ws.deserializeAttachment();
  if(!u||!u.id){if(m.t!=='join')return;if(this.users().length>=16){ws.send('{"t":"full"}');return ws.close(1000,'full')}
   u={id:'p'+crypto.randomUUID().slice(0,6),n:String(m.n||'PLAYER').replace(/[<>&"']/g,'').slice(0,14)||'PLAYER',k:0,d:0};ws.serializeAttachment(u);
   const R=this.roster();ws.send(JSON.stringify({t:'welcome',id:u.id,a:m.a==='lego'?'lego':'hall',r:R.n,s:R.s}));this.cast({t:'ros',r:R.n,s:R.s},ws);return}
  m.f=u.id;
  if(m.t==='s'||m.t==='sh')this.cast(m,ws);
  else if(m.t==='h'){for(const x of this.users())if(x.u.id===m.to)x.w.send(JSON.stringify(m))}
  else if(m.t==='k'&&m.v===u.id){for(const x of this.users())if(x.u.id===m.k&&x.w!==ws){x.u.k++;x.w.serializeAttachment(x.u)}u.d++;ws.serializeAttachment(u);this.cast(m,ws)}}
 webSocketClose(ws){try{ws.close()}catch(e){}this.after(ws)}
 webSocketError(ws){this.after(ws)}
 after(ws){const R=this.roster();this.cast({t:'ros',r:R.n,s:R.s},ws)}}
