
const mongoose = require("mongoose");
const Crossword = require("../models/Crossword");
const CrosswordTrickQuestion = require("../models/CrosswordTrickQuestion");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

exports.createTrickQuestion = async (req, res) => {
  try {
    const { crosswordId, entryId, question } = req.body;

    if (
      !isValidId(crosswordId) ||
      !isValidId(entryId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword or entry ID."
      });
    }

    if (!question || !String(question).trim()) {
      return res.status(400).json({
        success: false,
        message: "Question text is required."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    const entry = crossword.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "The selected entry does not belong to this crossword."
      });
    }

    const trickQuestion = await CrosswordTrickQuestion.create({
      crossword: crossword._id,
      entry: entry._id,
      question: String(question).trim(),
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Trick question created successfully.",
      trickQuestion
    });
  } catch (error) {
    console.error("Create trick question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create trick question."
    });
  }
};

exports.getTrickQuestions = async (req, res) => {
  try {
    const filter = {};

    if (req.query.crosswordId) {
      if (!isValidId(req.query.crosswordId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid crossword ID."
        });
      }

      filter.crossword = req.query.crosswordId;
    }

    if (req.query.active === "true") {
      filter.isActive = true;
    }

    if (req.query.active === "false") {
      filter.isActive = false;
    }

    const questions = await CrosswordTrickQuestion.find(filter)
      .populate("crossword", "title")
      .populate("createdBy", "discordUsername")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      questions
    });
  } catch (error) {
    console.error("Get trick questions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load trick questions."
    });
  }
};

exports.updateTrickQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { question, entryId, isActive } = req.body;

    if (!isValidId(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trick question ID."
      });
    }

    const trickQuestion = await CrosswordTrickQuestion.findById(
      questionId
    );

    if (!trickQuestion) {
      return res.status(404).json({
        success: false,
        message: "Trick question not found."
      });
    }

    if (question !== undefined) {
      if (!String(question).trim()) {
        return res.status(400).json({
          success: false,
          message: "Question text cannot be empty."
        });
      }

      trickQuestion.question = String(question).trim();
    }

    if (entryId !== undefined) {
      if (!isValidId(entryId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid entry ID."
        });
      }

      const crossword = await Crossword.findById(
        trickQuestion.crossword
      );

      const entry = crossword?.entries.id(entryId);

      if (!entry) {
        return res.status(404).json({
          success: false,
          message: "The selected entry does not belong to this crossword."
        });
      }

      trickQuestion.entry = entry._id;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false."
        });
      }

      trickQuestion.isActive = isActive;
    }

    await trickQuestion.save();

    return res.status(200).json({
      success: true,
      message: "Trick question updated successfully.",
      trickQuestion
    });
  } catch (error) {
    console.error("Update trick question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update trick question."
    });
  }
};

exports.deleteTrickQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;

    if (!isValidId(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trick question ID."
      });
    }

    const trickQuestion = await CrosswordTrickQuestion.findById(
      questionId
    );

    if (!trickQuestion) {
      return res.status(404).json({
        success: false,
        message: "Trick question not found."
      });
    }

    trickQuestion.isActive = false;
    await trickQuestion.save();

    return res.status(200).json({
      success: true,
      message: "Trick question deactivated successfully."
    });
  } catch (error) {
    console.error("Delete trick question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate trick question."
    });
  }
};
