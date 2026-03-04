const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { v4: uuidv4 } = require("uuid");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

let users = {};
let banned = new Set();
let messages = [];

const ranks = [
  { xp: 50, name: "TRASH" },
  { xp: 500, name: "BRONZE" },
  { xp: 1000, name: "IRON" },
  { xp: 5000, name: "SILVER" },
  { xp: 10000, name: "COPPER" },
  { xp: 15000, name: "GOLD" },
  { xp: 20000, name: "HYPER" },
  { xp: 25000, name: "EMERALD" },
  { xp: 40000, name: "DIAMOND" },
  { xp: 1000000, name: "HYPER MAX" }
];

function getRank(xp) {
  let rank = "BEGINNER";
  ranks.forEach(r => {
    if (xp >= r.xp) rank = r.name;
  });
  return rank;
}

app.get("/", (req, res) => {
  res.send("<h1>XP Chat Website Ready ✅</h1><p>Run locally with: npm install then node server.js</p>");
});

io.on("connection", socket => {

  socket.on("login", data => {
    if (banned.has(data.username)) return;

    if (users[data.username] && users[data.username].online){
      socket.emit("alreadyOnline");
      return;
    }

    if (!users[data.username]) {
      users[data.username] = {
        password: data.password,
        xp: 0,
        level: 1,
        rank: "BEGINNER",
        admin: data.password === "7654",
        verified:false,
        color:"black",
        online:true
      };
    } else {
      if (users[data.username].password !== data.password){
        return;
      }
      users[data.username].online=true;
    }

    socket.username = data.username;
    socket.emit("success", users[data.username]);
  });

  socket.on("sendMessage", text=>{
    const user = users[socket.username];
    if(!user) return;

    user.xp += 50;
    user.level = Math.floor(user.xp/100)+1;
    user.rank = getRank(user.xp);

    const msg = {
      id: uuidv4(),
      user: socket.username,
      text,
      color:user.color,
      admin:user.admin,
      verified:user.verified
    };

    messages.push(msg);
    io.emit("newMessage", msg);
    io.emit("updateUser", user);
  });

  socket.on("disconnect", ()=>{
    if(socket.username && users[socket.username]){
      users[socket.username].online=false;
    }
  });

});

server.listen(3000, () => console.log("Server running on port 3000"));
