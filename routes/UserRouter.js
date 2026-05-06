
const express = require("express");
const User = require("../db/userModel");
const router = express.Router();


router.post("/", async (request, response) => {
  
});

router.get("/list", async (request, response) => {
  try {
        const users = await User.find({}, "_id first_name last_name");
        response.status(200).send(users);
    } catch (err) {
        response.status(500).send({ error: "Lỗi server" });
    }
});

router.get("/:id", async (request, response) => {
    try{
        const user = await User.findById(request.params.id);
        const {_id, first_name, last_name, location, description, occupation} = user;
        response.json({_id, first_name, last_name, location, description, occupation});

    }catch(err){
        response.status(400).send("Lỗi " + err);
    }
});



module.exports = router;