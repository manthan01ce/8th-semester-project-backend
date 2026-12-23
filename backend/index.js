const app = require('./server');
require('./routes/index');

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
    console.log(`Server running on port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
});
