import express from "express";

const app = express();
const PORT = 3030;

app.listen(PORT, ()=>{
    console.log(`Server Running on http://localhost:${PORT}`)
});

app.get("/",(req, res)=>{
    res.send("Api running....")
});