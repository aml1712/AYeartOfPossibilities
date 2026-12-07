const express = require("express"); //require express to load
const app = express(); //app variable becomes how you access express framework
const port = 3000; //creates port
const cookieParser = require("cookie-parser"); //loads cookie parser into applicatiom

app.set("view engine", "hbs");
app.use(express.static("public"));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

// Homepage / Vision Board
app.get("/", (req, res) => {
    res.send("Welcome to A Year of Possibilities!");
});

// My Goals page
app.get("/goals", (req, res) => {
    res.send("My Goals");
});

// My Memories page
app.get("/memories", (req, res) => {
    res.send("My Memories");
});

// My Progress page
app.get("/progress", (req, res) => {
    res.send("My Progress");
});

// My Pictures page
app.get("/pictures", (req, res) => {
    res.send("My Pictures");
});















































// End of Code, Listen to Port
app.listen(port, () => {
    console.log(`A Year of Possibilities is running on port ${port}`);
});