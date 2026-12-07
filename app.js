const express = require("express"); //require express to load
const app = express(); //app variable becomes how you access express framework
const port = 3000; //creates port
const cookieParser = require("cookie-parser"); //loads cookie parser into applicatiom
const multer = require("multer");
const path = require("path");
const fs = require("fs");


const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "public/uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });



app.set("view engine", "hbs");
app.use(express.static("public"));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());



// Location of the inspiration data file
const inspirationFile = path.join(__dirname, "data", "inspirations.json");

// Read saved inspiration entries
function getInspirations() {
    const data = fs.readFileSync(inspirationFile, "utf8");
    return JSON.parse(data);
}

// Save inspiration entries
function saveInspirations(inspirations) {
    fs.writeFileSync(
        inspirationFile,
        JSON.stringify(inspirations, null, 2)
    );
}

// Homepage
app.get("/", (req, res) => {
    const inspirations = getInspirations();
    res.render("home", { inspirations });
});

// Open Add Inspiration page
app.get("/inspo", (req, res) => {
    res.render("add-inspiration");
});

// Also allow the original URL
app.get("/add-inspiration", (req, res) => {
    res.redirect("/inspo");
});

// Submit a new inspiration
app.post("/add-inspiration", upload.single("image"), (req, res) => {
    const inspirations = getInspirations();

    const newInspiration = {
        id: Date.now(),
        image: req.file ? "/uploads/" + req.file.filename : null,
        quote: req.body.quote,
        caption: req.body.caption,
        category: req.body.category,
        date: new Date().toLocaleDateString()
    };

    inspirations.push(newInspiration);

    saveInspirations(inspirations);

    // Return to homepage after submission
    res.redirect("/");
});






// Homepage / Vision Board
app.get("/", (req, res) => {
    res.render("home");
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


// Display the Edit Inspiration page
app.get("/edit-inspiration/:id", (req, res) => {
    const inspirations = getInspirations();

    const inspiration = inspirations.find(
        item => item.id.toString() === req.params.id
    );

    if (!inspiration) {
        return res.status(404).send("Inspiration not found.");
    }

    res.render("edit-inspiration", { inspiration });
});


// Save changes to an inspiration card
app.post("/edit-inspiration/:id", upload.single("image"), (req, res) => {
    const inspirations = getInspirations();

    const index = inspirations.findIndex(
        item => item.id.toString() === req.params.id
    );

    if (index === -1) {
        return res.status(404).send("Inspiration not found.");
    }

    // Update text fields
    inspirations[index].quote = req.body.quote;
    inspirations[index].caption = req.body.caption;
    inspirations[index].category = req.body.category;

    // Replace the picture only if a new one was uploaded
    if (req.file) {
        const oldImage = inspirations[index].image;

        inspirations[index].image = "/uploads/" + req.file.filename;

        // Remove the previous uploaded picture, if it exists
        if (oldImage && oldImage.startsWith("/uploads/")) {
            const oldFile = path.join(
                __dirname,
                "public",
                oldImage.replace(/^\/uploads\//, "uploads/")
            );

            if (fs.existsSync(oldFile)) {
                fs.unlinkSync(oldFile);
            }
        }
    }

    saveInspirations(inspirations);

    res.redirect("/");
});


// Delete an inspiration card
app.post("/delete-inspiration/:id", (req, res) => {
    const inspirations = getInspirations();

    const index = inspirations.findIndex(
        item => item.id.toString() === req.params.id
    );

    if (index === -1) {
        return res.status(404).send("Inspiration not found.");
    }

    const inspiration = inspirations[index];

    // Remove the uploaded image file, if applicable
    if (inspiration.image && inspiration.image.startsWith("/uploads/")) {
        const imageFile = path.join(
            __dirname,
            "public",
            inspiration.image.replace(/^\/uploads\//, "uploads/")
        );

        if (fs.existsSync(imageFile)) {
            fs.unlinkSync(imageFile);
        }
    }

    // Remove the card from the saved data
    inspirations.splice(index, 1);

    saveInspirations(inspirations);

    res.redirect("/");
});

// ==============================
// GOALS DATA STORAGE
// ==============================

const goalsFile = path.join(__dirname, "data", "goals.json");

// Read saved goals
function getGoals() {
    return JSON.parse(fs.readFileSync(goalsFile, "utf8"));
}

// Save goals
function saveGoals(goals) {
    fs.writeFileSync(goalsFile, JSON.stringify(goals, null, 2));
}


// ==============================
// MY GOALS PAGE
// ==============================

app.get("/goals", (req, res) => {

    const goals = getGoals();

    const totalGoals = goals.length;

    const completedGoals = goals.filter(
        goal => goal.completed
    ).length;

    const remainingGoals = totalGoals - completedGoals;

    res.render("goals", {
        goals,
        totalGoals,
        completedGoals,
        remainingGoals
    });

});


// ==============================
// ADD A NEW GOAL
// ==============================

app.post("/add-goal", (req, res) => {

    const goals = getGoals();

    const newGoal = {
        id: Date.now(),
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        targetDate: req.body.targetDate,
        completed: false,
        completionDate: null
    };

    goals.push(newGoal);

    saveGoals(goals);

    res.redirect("/goals");

});


// ==============================
// COMPLETE OR UNCOMPLETE GOAL
// ==============================

app.post("/complete-goal/:id", (req, res) => {

    const goals = getGoals();

    const goal = goals.find(
        item => item.id.toString() === req.params.id
    );

    if (!goal) {
        return res.status(404).send("Goal not found.");
    }

    goal.completed = !goal.completed;

    if (goal.completed) {
        goal.completionDate = new Date().toISOString().split("T")[0];
    } else {
        goal.completionDate = null;
    }

    saveGoals(goals);

    res.redirect("/goals");

});













































// End of Code, Listen to Port
app.listen(port, () => {
    console.log(`A Year of Possibilities is running on port ${port}`);
});