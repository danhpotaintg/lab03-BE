const express = require("express");
const Photo = require("../db/photoModel");
const router = express.Router();


router.get("/photoOfUser/:id", async (request, response) => {
  try{
    const photos = await Photo.find({user_id : request.params.id})
        .populate({
            path: "comments.user_id",
            model: "Users",
            select: "_id first_name last_name" 
        });

    if (!photos || photos.length === 0) {
        return response.status(400).send("Không tìm thấy ảnh cho người dùng này hoặc ID không hợp lệ.");
    }

    response.json(photos);

  }catch(err){
    console.error(err);
    response.status(400).send("Lỗi " + err.message);
  }
});

module.exports = router;
