const bcrypt = require("bcryptjs");

const password = "health_guntur@123";

bcrypt.hash(password, 10).then(hash => {
  console.log(hash);
});