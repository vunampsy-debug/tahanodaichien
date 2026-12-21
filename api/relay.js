const http = require("node:http");
const {WebSocketServer, WebSocket} = require("ws");

// Only pair two clients on this instance. Never persist room codes or packets.
const rooms = new Map();
const server = http.createServer((req,res)=>res.writeHead(426).end());
const sockets = new WebSocketServer({server, maxPayload:4096, perMessageDeflate:false,
  verifyClient:({origin,req})=>origin==="https://"+req.headers.host ||
    (origin==="http://"+req.headers.host && /^127\.0\.0\.1:\d+$/.test(req.headers.host))
});
sockets.on("connection",socket=>{
  let room, partner, budget=180, time=Date.now();
  const timeout=setTimeout(()=>socket.close(4000),8000);
  socket.on("error",()=>socket.terminate());
  socket.on("close",()=>{
    clearTimeout(timeout);
    if(room && rooms.get(room)===socket) rooms.delete(room);
    if(partner?.readyState===WebSocket.OPEN) partner.close(4001);
  });
  socket.on("message",(data,binary)=>{
    const now=Date.now();
    budget=Math.min(180,budget+(now-time)*.12)-1;
    time=now;
    if(binary||budget<0)return socket.close(1008);
    if(partner){
      if(partner.bufferedAmount>65536)return socket.close(1013);
      if(partner.readyState===WebSocket.OPEN)partner.send(data,{binary:false});
      return;
    }
    if(room)return socket.close(1008);
    const request=data.toString();
    if(!/^[01][A-Z2-9]{8}$/.test(request))return socket.close(1008);
    room=request.slice(1);
    clearTimeout(timeout);
    if(request[0]==="0"){
      if(rooms.has(room)||rooms.size>=500)return socket.close(4002);
      rooms.set(room,socket);
      socket.pair=guest=>{partner=guest;};
      socket.send("waiting");
      return;
    }
    const host=rooms.get(room);
    if(!host||host.readyState!==WebSocket.OPEN)return socket.close(4004);
    rooms.delete(room);
    partner=host;
    host.pair(socket);
    host.send("paired");
    socket.send("paired");
  });
});
module.exports=server;
