const express = require("express");
const app = express();
const cors = require("cors");
const dbConnect = require("./db/dbConnect");
const UserRouter = require("./routes/UserRouter");
const PhotoRouter = require("./routes/PhotoRouter");
const multer = require("multer");
const path = require("path");

dbConnect();

const User = require("./db/userModel");
const Photo = require("./db/photoModel");

const jwt = require("jsonwebtoken");
const JWT_SECRET = "danhdinhhoangptit";

app.use("/images", express.static(path.join(__dirname, "images")));

// Cấu hình Middleware hệ thống
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());

app.get("/", (request, response) => {
  response.send({ message: "Hello from photo-sharing app API!" });
});

app.post("/admin/register", async (req, res) => {
  try {
    const {
      login_name,
      password,
      first_name,
      last_name,
      location,
      description,
      occupation,
    } = req.body;

    if (!login_name || login_name.trim() === "") {
      return res.status(400).send("Vui lòng cung cấp tên username");
    }
    if (!password || password.trim() === "") {
      return res.status(400).send("Vui lòng nhập password");
    }
    if (!first_name || first_name.trim() === "") {
      return res.status(400).send("Vui lòng nhập First name");
    }
    if (!last_name || last_name.trim() === "") {
      return res.status(400).send("Vui lòng nhập Last name");
    }

    const existUser = await User.findOne({ login_name: login_name });
    if (existUser) {
      return res.status(400).send("Tên đăng nhập đã tồn tại trên hệ thống");
    }

    const newUser = new User({
      login_name: login_name,
      password: password,
      first_name: first_name,
      last_name: last_name,
      location: location || "",
      description: description || "",
      occupation: occupation || "",
    });

    await newUser.save();

    return res.status(200).json({
      message: "Đăng ký thành công!",
      login_name: newUser.login_name,
    });
  } catch (err) {
    console.error("Lỗi hệ thống tại route đăng ký:", err);
    return res.status(500).send("Internal Server Error: " + err.message);
  }
});

app.post("/admin/login", async (req, res) => {
  try {
    const { login_name, password } = req.body;

    if (!login_name) {
      return res.status(400).send("Vui lòng cung cấp login_name");
    }

    const user = await User.findOne({ login_name: login_name });

    if (!user || user.password != password) {
      return res.status(400).send("Tài khoản hoặc mật khẩu không chính xác");
    }

    const token = jwt.sign(
      {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
      },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.json({
      token: token,
      user: {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
      },
    }); //
  } catch (err) {
    console.error("Lỗi server tại route login:", err);
    return res.status(500).send("Internal Server Error: " + err.message);
  }
});

const requireJWTAuth = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).send("Unauthorized: Thiếu mã xác thực Token");
  }

  jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
    if (err) {
      return res
        .status(401)
        .send("Unauthorized: Mã Token không hợp lệ hoặc đã hết hạn");
    }

    req.user = decodedUser;
    next();
  });
};

app.use("/api/user", requireJWTAuth, UserRouter);
app.use("/api/photo", requireJWTAuth, PhotoRouter);

app.post("/admin/logout", (req, res) => {
  return res.status(200).send("Đăng xuất thành công");
});

app.post("/commentsOfPhoto/:photo_id", requireJWTAuth, async (req, res) => {
  try {
    const photoId = req.params.photo_id;
    const { comment } = req.body;

    if (!comment || comment.trim() === "") {
      return res.status(400).send("Nội dung bình luận không được để trống");
    }

    const photo = await Photo.findById(photoId);
    if (!photo) {
      return res.status(404).send("Không tìm thấy ảnh");
    }

    const loggedInUserId = req.user._id;

    photo.comments.push({
      comment: comment,
      user_id: loggedInUserId,
      date_time: new Date(),
    });

    await photo.save();

    const updatedPhoto = await Photo.findById(photoId).populate({
      path: "comments.user_id",
      select: "_id first_name last_name",
    });

    res.status(200).json(updatedPhoto);
  } catch (err) {
    res.status(500).send("Lỗi server: " + err.message);
  }
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Lưu ảnh thẳng vào thư mục images
    cb(null, "./images");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });

app.post(
  "/photos/new",
  requireJWTAuth,
  upload.single("photo"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).send("Không có file nào được tải lên.");
      }

      const loggedInUserId = req.user._id;

      const newPhoto = new Photo({
        file_name: req.file.filename,
        date_time: new Date(),
        user_id: loggedInUserId,
        comments: [],
      });

      await newPhoto.save();
      return res.status(200).json(newPhoto);
    } catch (err) {
      console.error("Lỗi tải ảnh:", err);
      return res.status(500).send("Lỗi server khi tải ảnh lên: " + err.message);
    }
  }
);

app.listen(8081, () => {
  console.log("Server is running on port 8081");
});
