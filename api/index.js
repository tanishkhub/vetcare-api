let handler;
try {
  handler = require('../app');
} catch (err) {
  handler = (req, res) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'text/plain');
    res.end(`BOOT_FAIL\n${err && err.stack}`);
  };
}
module.exports = handler;
