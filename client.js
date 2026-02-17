import net from "node:net";
import { createInterface } from "node:readline/promises";
async function startChat() {
  // creating interface
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "-->>>>",
  });
// const username = await rl.question("enter you username -\n");
// const token = await rl.question('enter your password -');




  // establish connection with server
  const client = net.createConnection({ host: "127.0.0.1", port: 1337 }, () => {
    console.log("client connected to the server!");
  });
  
  client.on('connect' , () => {
    // authenticate the user
      const auth = buildCommand(
    "AUTH",
    { User : 'rahul', Token : 'secret123'},
    ""
  );
    client.write(auth);
    rl.prompt();
  })
   const validMsgCommands = ['join' , 'send' , 'leave'];
   rl.on("line" , async(input) => {
     if(!validMsgCommands.includes(input.split('/')[1])){
       console.log('not a valid command');
      //  rl.close();
       return;
      }

     if(input === '/join'){
          const command = buildCommand('JOIN' , {'room' : 'general'} , '');
          client.write(command);
     }

     if(input === '/send'){
       // console.log('write down you message :\n');
       const msg = await rl.question('write down your msg :\n');
       const command = buildCommand('SEND' , {} , msg);
       client.write(command);
     }

     if(input === '/leave'){
        const command = buildCommand('LEAVE' , {} , '');
        client.write(command);
        process.exit(0);
     }
   });

  client.on("data", (chunk) => {
    console.log("Recieved :" + chunk.toString());
  });

}

// build the command through this function 
function buildCommand(command, header, body) {
  //     CHAT/1.0 AUTH
  // User: alice
  // Token: secret123
  // Content-Length: 0

  let startLine = `CHAT/1.0 ${command}`;
  let headerLines = [];
  let found = false;
  for (let i in header) {
      if(i === 'content-length'){
          found = true;
        }
     const headerformat = `${i}:${header[i]}`;
     headerLines.push(headerformat);
  };

     if(!found){
          headerLines.push(`content-length:${body.length}`);
      }

  const formatLines = `${startLine}\r\n${headerLines
    .map((v) => (v + '\r\n'))
    .join("")}\r\n${body}`;
  return formatLines;
}

startChat();
