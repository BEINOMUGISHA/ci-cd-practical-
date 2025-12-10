const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('<h1>CI/CD Practical Test – Deployed Successfully! 🚀</h1><p>Current time: ' + new Date() + '</p>');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});<h3>This line added from dev-feature branch</h3>
