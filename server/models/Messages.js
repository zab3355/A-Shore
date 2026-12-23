const mongoose = require('mongoose')
const toCallback = require('./toCallback');

mongoose.Promise = global.Promise;

let MessagesModel = {};

const MessagesSchema = new mongoose.Schema({
    content: {
        type: String,
        required: true
    },
    title: {
      type: String,
      default: "An inspirational bottle title."
    },
    postedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users'
    },
    comments: [{
        // _id: {
        //   type: mongoose.Schema.Types.ObjectId,
        //   auto: true
        // },
        text: String,
        postedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Users'
        },
        createdDate: {
            type: Date,
            default: Date.now,
        },
        numberOfLikes: {
            type: Number,
            default: 0,
        }
    }],
    viewedBy: [{
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Users'
        }
    }],

});
//getting all the messages
MessagesSchema.statics.getAllMessages = (cb) =>
toCallback(MessagesModel.find({}).populate("postedBy").populate("comments.postedBy").lean(), cb)

MessagesSchema.statics.getMessage = (id, cb) => {
    //the fields we are looking for
    const fields = {_id: id};
    toCallback(MessagesModel.find(fields).lean(), cb)
};

MessagesModel = mongoose.model('Messages', MessagesSchema);

module.exports = {
    MessagesModel,
    MessagesSchema
}
