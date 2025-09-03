const express = require("express");
const app = express();
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
});

const User = mongoose.model("User", userSchema);

const exerciseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true },
  date: { type: Date, required: true }
});

const Exercise = mongoose.model("Exercise", exerciseSchema);

async function createAndSaveUser(username) {
  const newUser = new User({ username });
  const savedUser = await newUser.save();
  return savedUser;
}

// exercise = { description: '...', duration: '...', date: '...' }
async function createAndSaveExcercise(userId, exercise) {
  const newExercise = new Exercise({ userId, ...exercise });
  const savedExercise = await newExercise.save();

  return savedExercise;
}

// Middleware to parse HTML forms bodies
app.use(express.urlencoded({ extended: true }));

app.use(cors());
app.use(express.static("public"));
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html");
});

// Step 2
app.post("/api/users", async (req, res) => {
  try {
    const savedUser = await createAndSaveUser(req.body.username);
    // Step 3
    res.json(savedUser);
  } catch (err) {
    res.json({ error: err.message });
  }
});

// Step 4
app.get("/api/users", async (_req, res) => {
  try {
    const usersResponse = await User.find();

    // Step 5 & 6
    res.json(usersResponse);
  } catch (err) {
    res.json({ error: err.message });
  }
});

// Step 7
app.post("/api/users/:_id/exercises", async (req, res) => {
  try {
    const userId = req.params._id;
    const { description, duration } = req.body;
    const date = req.body.date
      ? new Date(req.body.date).toDateString()
      : new Date().toDateString();

    const savedExercise = await createAndSaveExcercise(userId, {
      description,
      duration: parseInt(duration),
      date,
    });


    const userResponse = await User.findById(userId);
    const { username, _id } = userResponse;

    // Step 8
    res.json({
      username,
      description,
      duration: parseInt(duration),
      date,
      _id,
    });
  } catch (err) {
    res.json({ error: err.message });
  }
});

// Step 9
app.get("/api/users/:_id/logs", async (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;


  const query = { userId };

  if (from || to) {
    query.date = {};
    if (from) query.date.$gte = new Date(from);
    if (to) {
      const toDate = new Date(to);
      // avanzar un día completo
      toDate.setDate(toDate.getDate() + 1);

      query.date.$lt = toDate;
    }
  }

  try {
    const userResponse = await User.findById(userId);
    const { username, _id } = userResponse;

    let response = Exercise.find(query);

    if (limit) {
      response = response.limit(parseInt(limit));
    }

    const logResponse = await response.exec();

    const log = logResponse.map((el) => ({
      description: el.description,
      duration: el.duration,
      date: el.date.toDateString(),
    }));

    // Step 10-15
    res.json({ username, count: logResponse.length, _id, log });
  } catch (err) {
    res.json({ error: err.message });
  }
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log("Your app is listening on port " + listener.address().port);
});
