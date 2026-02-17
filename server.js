import net from "node:net";

const PORT = 1337;
const clients = [];

const server = net.createServer((socket) => {
  // authenticate the user
  socket.setEncoding("utf-8");
  socket.isAuthenticated = false;
  socket.joined = false;
  socket.username = "";
  clients.push(socket);
  console.log(`total number of clients ${clients.length}`);

  // socket.write("you are connected!\n");

  socket.on("data", (data) => {
    // parse the the message from the function give in the string format {protocolVersion , command , body , headers}
    const message = parseData(data);
    handleMessage(socket, message);
  });

  // remove socket that are not in use
  socket.on("close", () => {
    disconnectClient(socket);
  });

  // handle error
  socket.on("error", (err) => {
    // console.error("error :", err);
    if (err.code === "ECONNRESET") {
      console.log("client disconnected forcefully!");
    } else {
      console.log("ERROR", err);
    }
  });
});

function handleMessage(socket, message) {
  switch (message.command) {
    case "AUTH":
      handleAuth(socket, message);
      break;
    case "JOIN":
      handleJoin(socket, message);
      break;
    case "SEND":
      handleSend(socket, message);
      break;
    case "LEAVE":
      handleLeave(socket, message);
      break;
    default:
      socket.write(
        buildServerCommand("ERROR", "ERROR", { command: "unkonwn" } , "")
      );
      return;
  }
}
//handlAuth functionality [AUTH]
function handleAuth(socket, message) {
  const { parsedObject } = message;
  const { User, Token } = parsedObject;

  // validate user and password []
  if (!User || !Token || Token !== "secret123") {
    socket.write(
      buildServerCommand(
        "ERROR",
        "AUTH",
        { "content-length": 0, ERROR: "not-authenticated" },
        ""
      )
    );
    socket.end();
    return;
  }
  socket.isAuthenticated = true;
  socket.username = User;

  const testbuild = buildServerCommand(
    "OK",
    "AUTH",
    { "content-length": 0 },
    "",
    User
  );
  socket.write(testbuild);
}

function handleJoin(socket, message) {
  if (socket.joined) {
    socket.write(
      buildServerCommand("ERROR", "JOIN", { ERROR: "already-joined" }, "", "")
    );
    return;
  }
  socket.joined = true;
  // broadcast the message to all the joined clients
  broadcast(
    createServerMessage(`${socket.username} has joined the chat!`, "JOIN"),
    socket
  );
  socket.write(buildServerCommand("OK", "JOIN", { "content-length": "0" }, ""));
  console.log(`User ${socket.username} has joined the chat!`);
}
// handle messages
function handleSend(socket, message) {
  // check auth
  if (!socket.isAuthenticated || !socket.joined) {
    socket.write(
      buildServerCommand(
        "ERROR",
        "SEND",
        { "content-length": "0", ERROR: "USER NOT AUTHENTICATED OR JOINED" },
        "",
        ""
      )
    );
    socket.end();
    return;
  }
  const msg = message.body;
  broadcast(`User ${socket.username} says ${msg}`, socket);
  console.log(`Broadcasted msg ${msg}`);
}
// create server message
function createServerMessage(text, responseFor) {
  return buildServerCommand(
    "MESSAGE",
    responseFor,
    { "content-length": text.length },
    text,
    "SERVER"
  );
}
// handle leave

function handleLeave(socket, message) {
  if (!socket.isAuthenticated) {
    console.log("this block is running");
    socket.write(
      buildServerCommand("ERROR", "LEAVE", { ERROR: "INVALID USER" }, "", "")
    );
    return;
  }
  disconnectClient(socket);
  console.log(`Client ${socket.username} is disconnected from the chat!`);
  broadcast(
    createServerMessage(
      `Client ${socket.username} is disconnected from the chat!`,
      "LEAVE"
    ),
    socket
  );
}

//build server command
function buildServerCommand(command, responseFor, headers, body, user) {
  const headersList = [];
  headersList.push(`Response-For:${responseFor}`);

  for (let key in headers) {
    let listItem = `${key}:${headers[key]}`;
    headersList.push(listItem);
  }
  return `CHAT/1.0 ${command}\r\n${headersList
    .map((v) => v + "\r\n")
    .join("")}\r\n${body}\r\n`;
}

// decouple the data which are coming in form of string
function parseData(data) {
  const parsedMsg = data.split("\r\n\r\n");
  if (parsedMsg.length < 2) return null;
  const headerPart = parsedMsg[0];
  const body = parsedMsg[1];

  if (headerPart.length === 0) return null;
  const firstLine = headerPart.split("\r\n")[0].split(" ");

  if (firstLine.length < 2) return null;
  const protocolVersion = firstLine[0];
  const command = firstLine[1];

  const splitStringObject = headerPart.split("\r\n");

  let parsedObject = {};
  for (let i = 1; i < splitStringObject.length; i++) {
    const check = splitStringObject[i].split(":");
    parsedObject[check[0].trim()] = check[1].trim();
  }
  if (parsedObject["content-length"].toString() !== body.length.toString()) {
    console.warn("content length is not matching with body length");
  }

  return { protocolVersion, command, body, parsedObject };
}

// handle disconnect

function disconnectClient(socket) {
  const idx = clients.indexOf(socket);
  if (idx !== -1) {
    clients.splice(idx, 1);
    console.log(`total number of clients ${clients.length}`);
  }
}

// handle broadcast messages
function broadcast(message, senderSocket) {
  clients.forEach((client) => {
    if (client !== senderSocket && client.joined) {
      client.write(message);
    }
  });
}
// handle the server error
server.on("error", (err) => {
  console.error("error :", err);
});

server.listen(PORT, () => console.log("TCP server is running on port " + PORT));
