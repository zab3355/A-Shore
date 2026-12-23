// Mongoose 7+ no longer accepts callbacks. This adapter keeps the existing
// callback-style model statics working on top of the promise API.
module.exports = (query, callback) => query.exec().then(
    (result) => callback(null, result),
    (err) => callback(err),
);
