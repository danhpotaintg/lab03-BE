
const express = require("express");
const User = require("../db/userModel");
const router = express.Router();


router.delete("/:id", async (request, response) => {
  try {
    const user = await User.findByIdAndDelete(request.params.id);
    if (!user) {
      return response.status(404).json({ message: "Khong tim thay user" });
    }
    response.status(200).json({ message: "Xoa thanh cong" });
  } catch (error) {
    response.status(500).json({ message: error.message });
  }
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