const express = require("express"); //require express to load
const app = express(); //app variable becomes how you access express framework
const port = process.env.PORT || 3000;; //creates port
const cookieParser = require("cookie-parser"); //loads cookie parser into applicatiom
const multer = require("multer");
const path = require("path");
const fs = require("fs");



// ---------------------------------------------
// PERMANENT RENDER STORAGE
// ---------------------------------------------

const DATA_DIR = path.join("/var/data", "data");
const UPLOAD_DIR = path.join("/var/data", "uploads");

// Create permanent storage folders
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Copy existing project data to the disk on first deployment.
// Existing disk files are never overwritten.
const migrationDataDir = path.join(__dirname, "migration-data", "data");
const migrationUploadsDir = path.join(__dirname, "migration-data", "uploads");

if (fs.existsSync(migrationDataDir)) {
    fs.readdirSync(migrationDataDir).forEach(file => {
        const source = path.join(migrationDataDir, file);
        const destination = path.join(DATA_DIR, file);

        if (fs.statSync(source).isFile() && !fs.existsSync(destination)) {
            fs.copyFileSync(source, destination);
        }
    });
}

if (fs.existsSync(migrationUploadsDir)) {
    fs.readdirSync(migrationUploadsDir).forEach(file => {
        const source = path.join(migrationUploadsDir, file);
        const destination = path.join(UPLOAD_DIR, file);

        if (fs.statSync(source).isFile() && !fs.existsSync(destination)) {
            fs.copyFileSync(source, destination);
        }
    });
}


app.set("view engine", "hbs");

// Serve uploaded pictures from the permanent Render disk
app.use("/uploads", express.static(UPLOAD_DIR));

// Serve the rest of the website's public files
app.use(express.static("public"));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());


// Storage
const storage = multer.diskStorage({

    // Save uploaded pictures to the permanent Render disk
    destination: function (req, file, cb) {
        cb(null, UPLOAD_DIR);
    },

    // Give each uploaded picture a unique filename
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }

});

const upload = multer({ storage: storage });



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
const memoriesFile = path.join(DATA_DIR, "memories.json");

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
const inspirationFile = path.join(DATA_DIR, "inspirations.json");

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
        type: req.body.type,
        image: req.file ? "/uploads/" + req.file.filename : null,
        quote: req.body.quote || "",
        caption: req.body.caption || "",
        category: req.body.type === "image" ? req.body.category : "",
        date: new Date().toLocaleDateString()
    };

    if (newInspiration.type === "quote" && !newInspiration.quote.trim()) {
        return res.status(400).send("Please enter a quote.");
    }

    if (newInspiration.type === "image" && !newInspiration.image) {
        return res.status(400).send("Please upload a picture.");
    }

    if (newInspiration.type === "image" && !newInspiration.category) {
        return res.status(400).send("Please choose a picture category.");
    }

    inspirations.push(newInspiration);

    saveInspirations(inspirations);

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

const goalsFile = path.join(DATA_DIR, "goals.json");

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




//--------------------------------------- MY PICTURES ---------------------------------
// My Pictures page
// My Pictures page
app.get("/pictures", (req, res) => {

    const memories = getMemories();
    const uploadedPictures = getPictures();

    const pictures = [];

    // Add photos from My Memories
    memories.forEach(memory => {
        if (memory.image) {
            pictures.push({
                image: memory.image,
                source: "memory",
                date: memory.createdAt || 0
            });
        }
    });

    // Add independently uploaded pictures
   // Add independently uploaded pictures
uploadedPictures.forEach(picture => {
    pictures.push({
        id: picture.id,
        image: picture.image,
        source: "uploaded",
        date: picture.createdAt || 0
    });
});

    // Newest pictures first
    pictures.sort((a, b) => b.date - a.date);

    res.render("pictures", {
        pictures: pictures
    });

});

// Pictures JSON file
const picturesFile = path.join(DATA_DIR, "pictures.json");

// Get all pictures
function getPictures() {
    return JSON.parse(fs.readFileSync(picturesFile, "utf8"));
}

// Save pictures
function savePictures(pictures) {
    fs.writeFileSync(picturesFile, JSON.stringify(pictures, null, 2));
}

// Upload pictures directly to My Pictures
app.post("/add-picture", upload.array("pictures", 20), (req, res) => {

    const pictures = getPictures();

    if (!req.files || req.files.length === 0) {
        return res.status(400).send("Please select at least one picture.");
    }

    // Save every uploaded picture
    req.files.forEach(file => {

        pictures.push({
            id: Date.now() + Math.random(),
            image: "/uploads/" + file.filename,
            createdAt: Date.now()
        });

    });

    savePictures(pictures);

    res.redirect("/pictures");

});


// Delete a picture uploaded directly to My Pictures
app.post("/delete-picture/:id", (req, res) => {

    const pictures = getPictures();

    // Find the picture using its ID
    const index = pictures.findIndex(
        picture => picture.id.toString() === req.params.id
    );

    if (index === -1) {
        return res.status(404).send("Picture not found.");
    }

    const picture = pictures[index];

    // Delete the uploaded image file
    if (picture.image && picture.image.startsWith("/uploads/")) {

        const imageFile = path.join(
            __dirname,
            "public",
            "uploads",
            path.basename(picture.image)
        );

        if (fs.existsSync(imageFile)) {
            fs.unlinkSync(imageFile);
        }
    }

    // Remove only this picture from pictures.json
    pictures.splice(index, 1);

    savePictures(pictures);

    res.redirect("/pictures");

});


//--------------------------------------- END OF MY PICTURES ---------------------------------





//--------------------------------------- MY PROGRESSS ---------------------------------

// My Progress page
app.get("/progress", (req, res) => {

    const goals = getGoals();

    // Calculate overall goal statistics
    const totalGoals = goals.length;

    const completedGoalList = goals.filter(goal => goal.completed);

    const completedGoals = completedGoalList.length;

    const remainingGoals = totalGoals - completedGoals;

    // Calculate completion percentage
    const completionPercentage = totalGoals === 0
        ? 0
        : Math.round((completedGoals / totalGoals) * 100);

    // Create a message based on overall progress
    let progressMessage;

    if (totalGoals === 0) {
        progressMessage = "Your journey starts with your first goal!";
    } else if (completionPercentage === 100) {
        progressMessage = "Amazing! You've completed every goal!";
    } else if (completionPercentage >= 75) {
        progressMessage = "You're so close! Keep going!";
    } else if (completionPercentage >= 50) {
        progressMessage = "You're making wonderful progress!";
    } else if (completionPercentage > 0) {
        progressMessage = "Every accomplishment is a step forward!";
    } else {
        progressMessage = "Your goals are waiting. You've got this!";
    }

    // Group goals by category
    const categoryMap = {};

    goals.forEach(goal => {

        const category = goal.category || "Other";

        if (!categoryMap[category]) {
            categoryMap[category] = {
                category: category,
                total: 0,
                completed: 0
            };
        }

        categoryMap[category].total++;

        if (goal.completed) {
            categoryMap[category].completed++;
        }

    });

    // Calculate each category's completion percentage
    const categoryStats = Object.values(categoryMap).map(item => {

        return {
            ...item,
            percentage: Math.round(
                (item.completed / item.total) * 100
            )
        };

    });

    // Display completed goals newest first
    completedGoalList.sort((a, b) => {
        return (b.completionDate || "").localeCompare(
            a.completionDate || ""
        );
    });

    res.render("progress", {
        totalGoals,
        completedGoals,
        remainingGoals,
        completionPercentage,
        progressMessage,
        categoryStats,
        completedGoalList
    });

});


//--------------------------------------- END OF MY PROGRESSS ---------------------------------





// End of Code, Listen to Port
app.listen(port, "0.0.0.0", () => {
    console.log(`A Year of Possibilities is running on port ${port}`);
});