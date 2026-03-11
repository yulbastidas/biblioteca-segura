const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");

const app = express();

app.use(bodyParser.json());
app.use(cors());

const PORT = 3000;
const JWT_SECRET = "biblioteca_super_secreta";

let usuarios = [
{
id:1,
email:"bastidastatiana39@gmail.com",
password:"1230809075",
role:"admin",
librosPrestados:[]
},
{
id:2,
email:"bastidastatiana39@gmail.com",
password:"1230809075",
role:"estudiante",
librosPrestados:["El principito","1984"]
}
];

let codigos2FA = {};
let refreshTokens = [];

const transporter = nodemailer.createTransport({
service:"gmail",
auth:{
user:"bastidastatiana39@gmail.com",
pass:"wzxxesgojjquoobn"
}
});

function verificarToken(req,res,next){
const authHeader = req.headers["authorization"];
const token = authHeader && authHeader.split(" ")[1];
if(!token) return res.sendStatus(401);

jwt.verify(token,JWT_SECRET,(err,user)=>{
if(err) return res.sendStatus(403);
req.user = user;
next();
});
}

app.get("/",(req,res)=>{
res.send("API Biblioteca funcionando");
});

app.post("/login-paso1",(req,res)=>{

const {email,password} = req.body;

const usuario = usuarios.find(
u => u.email === email && u.password === password
);

if(!usuario){
return res.status(401).json({
mensaje:"Credenciales incorrectas"
});
}

const codigo = Math.floor(1000 + Math.random()*9000);

codigos2FA[email] = codigo;

const mailOptions = {
from:"Biblioteca Seguridad",
to:email,
subject:"Código de verificación Biblioteca",
text:"Tu código de verificación es: "+codigo
};

transporter.sendMail(mailOptions,(error,info)=>{

if(error){
return res.status(500).json({
mensaje:"Error enviando correo"
});
}

res.json({
mensaje:"Código enviado al correo"
});

});

});

app.post("/login-paso2",(req,res)=>{

const {email,codigo} = req.body;

const codigoGuardado = codigos2FA[email];

if(!codigoGuardado || codigoGuardado != codigo){
return res.status(401).json({
mensaje:"Código incorrecto"
});
}

const usuario = usuarios.find(u => u.email === email);

const accessToken = jwt.sign(
{
id:usuario.id,
role:usuario.role
},
JWT_SECRET,
{expiresIn:"15s"}
);

const refreshToken = jwt.sign(
{
id:usuario.id
},
JWT_SECRET,
{expiresIn:"1d"}
);

refreshTokens.push(refreshToken);

res.json({
accessToken,
refreshToken
});

});

app.get("/mi-espacio",verificarToken,(req,res)=>{

if(req.user.role !== "estudiante"){
return res.status(403).json({
mensaje:"Acceso solo para estudiantes"
});
}

const usuario = usuarios.find(u => u.id === req.user.id);

res.json({
librosPrestados:usuario.librosPrestados
});

});

app.get("/dashboard-admin",verificarToken,(req,res)=>{

if(req.user.role !== "admin"){
return res.status(403).json({
mensaje:"Acceso solo para admin"
});
}

res.json({
inventario:[
"El principito",
"1984",
"Cien años de soledad",
"Don Quijote"
]
});

});

app.post("/refresh-token",(req,res)=>{

const {refreshToken} = req.body;

if(!refreshToken || !refreshTokens.includes(refreshToken)){
return res.sendStatus(403);
}

jwt.verify(refreshToken,JWT_SECRET,(err,user)=>{

if(err) return res.sendStatus(403);

const newAccessToken = jwt.sign(
{
id:user.id
},
JWT_SECRET,
{expiresIn:"15s"}
);

res.json({
accessToken:newAccessToken
});

});

});

app.listen(PORT,()=>{
console.log("Servidor ejecutándose en puerto "+PORT);
});