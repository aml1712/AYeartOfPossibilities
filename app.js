const express = require("express"); //require express to load
const app = express(); //app variable becomes how you access express framework
const port = 3000; //creates port
const cookieParser = require("cookie-parser"); //loads cookie parser into applicatiom
const multer = require("multer");
const path = require("path");
const fs = require("fs");


app.set("view engine", "hbs");
app.use(express.static("public"));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());

//Storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, "public", "uploads");

        // Create the folder if it doesn't exist
        fs.mkdirSync(uploadPath, { recursive: true });

        cb(null, uploadPath);
    },

    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage }); //storage



//Format Date in dd/mm/yyyy
function formatDate(dateString) {
    if (!dateString) return "";

    const [year, month, day] = dateString.split("-");

    return `${month}/${day}/${year}`;
};







//--------------------------------------- MEMORY --------------------------------------

// Open Add Memory page
app.get("/add-memory", (req, res) => {

    const goals = getGoals();

    res.render("add-memory", {
        goals: goals
    });

});

// Save a new memory
app.post("/add-memory", upload.single("image"), (req, res) => {

    const memories = getMemories();
    const goals = getGoals();

    const selectedGoal = goals.find(
        goal => goal.id.toString() === req.body.goalId
    );


    const newMemory = {
        id: Date.now(),
        title: req.body.title,
        goalId: req.body.goalId,
        goalTitle: selectedGoal.title,
        date: formatDate(req.body.date),
        image: req.file ? "/uploads/" + req.file.filename : null,
        reflection: req.body.reflection
    };

    memories.push(newMemory);

    saveMemories(memories);

    res.redirect("/memories");

});


// Open Edit Memory page
app.get("/edit-memory/:id", (req, res) => {

    const memories = getMemories();
    const goals = getGoals();

    const memory = memories.find(
        item => item.id.toString() === req.params.id
    );

    if (!memory) {
        return res.status(404).send("Memory not found.");
    }

    // Convert MM/DD/YYYY into YYYY-MM-DD for the date input
    const [month, day, year] = memory.date.split("/");

    const editMemory = {
        ...memory,
        inputDate: `${year}-${month}-${day}`
    };

    // Prepare goals and identify the selected one
    const goalOptions = goals.map(goal => ({
        ...goal,
        selected: goal.id.toString() === memory.goalId.toString()
    }));

    res.render("edit-memory", {
        memory: editMemory,
        goals: goalOptions
    });

});



// Save edited memory
app.post("/edit-memory/:id", upload.single("image"), (req, res) => {

    const memories = getMemories();
    const goals = getGoals();

    const memory = memories.find(
        item => item.id.toString() === req.params.id
    );

    if (!memory) {
        return res.status(404).send("Memory not found.");
    }

    const selectedGoal = goals.find(
        goal => goal.id.toString() === req.body.goalId
    );

    if (!selectedGoal) {
        return res.status(400).send("Please select a valid goal.");
    }

    memory.title = req.body.title;
    memory.goalId = req.body.goalId;
    memory.goalTitle = selectedGoal.title;
    memory.date = formatDate(req.body.date);
    memory.reflection = req.body.reflection;

    // Replace the old image only if a new one was uploaded
    if (req.file) {

        const oldImage = memory.image;

        memory.image = "/uploads/" + req.file.filename;

        // Delete the previous uploaded image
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

    saveMemories(memories);

    res.redirect("/memories");

});


// Delete a memory
app.post("/delete-memory/:id", (req, res) => {

    const memories = getMemories();

    const index = memories.findIndex(
        item => item.id.toString() === req.params.id
    );

    if (index === -1) {
        return res.status(404).send("Memory not found.");
    }

    const memory = memories[index];

    // Delete the uploaded photo if it exists
    if (memory.image && memory.image.startsWith("/uploads/")) {

        const imageFile = path.join(
            __dirname,
            "public",
            memory.image.replace(/^\/uploads\//, "uploads/")
        );

        if (fs.existsSync(imageFile)) {
            fs.unlinkSync(imageFile);
        }
    }

    // Remove the memory from the array
    memories.splice(index, 1);

    saveMemories(memories);

    res.redirect("/memories");

});

app.get("/memories", (req, res) => {
    const memories = getMemories();

    res.render("memories", {
        memories: memories
    });
});


// Memories JSON file
const memoriesFile = path.join(__dirname, "data", "memories.json");

// Get all memories
function getMemories() {
    return JSON.parse(fs.readFileSync(memoriesFile, "utf8"));
}

// Save memories
function saveMemories(memories) {
    fs.writeFileSync(memoriesFile, JSON.stringify(memories, null, 2));
}


//--------------------------------------- END OF MEMORY --------------------------------------





//--------------------------------------- INSPIRATION ------------------------------------------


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

//--------------------------------------- END OF INSPIRATION ---------------------------------








//--------------------------------------- GOALS ---------------------------------

const goalsFile = path.join(__dirname, "data", "goals.json");

// Read saved goals
function getGoals() {
    return JSON.parse(fs.readFileSync(goalsFile, "utf8"));
}

// Save goals
function saveGoals(goals) {
    fs.writeFileSync(goalsFile, JSON.stringify(goals, null, 2));
}



// MY GOALS PAGE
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


// ADD A NEW GOAL
app.post("/add-goal", (req, res) => {

    const goals = getGoals();

    const newGoal = {
        id: Date.now(),
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        targetDate: formatDate(req.body.targetDate),
        completed: false,
        completionDate: null
    };

    goals.push(newGoal);

    saveGoals(goals);

    res.redirect("/goals");

});




// COMPLETE OR UNCOMPLETE GOAL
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
        goal.completionDate = formatDate(
    new Date().toLocaleDateString("en-GB")
        .split("/")
        .reverse()
        .join("-")
);
    } else {
        goal.completionDate = null;
    }

    saveGoals(goals);

    res.redirect("/goals");

});

// DISPLAY THE EDIT GOAL PAGE
app.get("/edit-goal/:id", (req, res) => {
    const goals = getGoals();

    const goal = goals.find(
        item => item.id.toString() === req.params.id
    );

    if (!goal) {
        return res.status(404).send("Goal not found.");
    }

    const [month, day, year] = goal.targetDate.split("/");

const editGoal = {
    ...goal,
    targetDate: `${year}-${month}-${day}`
};

res.render("edit-goal", { goal: editGoal });

res.render("edit-goal", { goal: editGoal });
});




// SAVE THE EDITED GOAL
app.post("/edit-goal/:id", (req, res) => {
    const goals = getGoals();

    const goal = goals.find(
        item => item.id.toString() === req.params.id
    );

    if (!goal) {
        return res.status(404).send("Goal not found.");
    }

    goal.title = req.body.title;
    goal.description = req.body.description;
    goal.category = req.body.category;
   goal.targetDate = formatDate(req.body.targetDate);

    saveGoals(goals);

    res.redirect("/goals");
});


// DELETE A GOAL
app.post("/delete-goal/:id", (req, res) => {
    const goals = getGoals();

    const index = goals.findIndex(
        item => item.id.toString() === req.params.id
    );

    if (index === -1) {
        return res.status(404).send("Goal not found.");
    }

    goals.splice(index, 1);

    saveGoals(goals);

    res.redirect("/goals");
});


//--------------------------------------- END OF GOALS ---------------------------------









// End of Code, Listen to Port
app.listen(port, () => {
    console.log(`A Year of Possibilities is running on port ${port}`);
});