const axios = require('axios').default;
const mongoose = require('mongoose');

const models = require('../models');
const { Messages } = models;

// SECURITY helpers: coerce request values to strings (blocks operator
// injection) and resolve the acting user from the server-side session
// rather than trusting an id supplied in the request body.
const str = (v) => (v === undefined || v === null ? '' : `${v}`);
const validId = (v) => mongoose.isValidObjectId(str(v));
const sessionUserId = (req) => (req.session && req.session.account ? `${req.session.account._id}` : null);


const getAllMessages = (req, res) => Messages.MessagesModel.getAllMessages((err, docs) => {
    if (err || !docs) {
        console.log(err)
      return res.status(404).json({ error: 'No Messages Found' });
    }

    return res.json({data: docs});
});

const getMessage = (req, res) => {
  if (!validId(req.query.id)) {
    return res.status(400).json({ error: 'valid id is required' });
  }
  return Messages.MessagesModel.getMessage(str(req.query.id), (err,doc) => {
    if (err || !doc) {
      return res.status(404).json({ error: 'Could Not Find Message' });
    }
    return res.json({ data: doc });
  });
};

const addComment = (req, res) => {
  if (!validId(req.body.id)) {
    return res.status(400).json({ error: 'id is required' });
  };
  if (!req.body.commentText) {
    return res.status(400).json({ error: 'Comment Text is required' });
  }
  const userId = sessionUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Login required' });
  }
  const comment = {text: str(req.body.commentText).slice(0, 2000), postedBy: userId }
  return Messages.MessagesModel.findOneAndUpdate(
    {_id: str(req.body.id)},
    { $push: {comments: comment} },
    (err, success) => {
      if (err) {
        return res.status(400).json({error: 'Could Not Add Comement'})
      }
      return res.json({data: success})
    }
  )
};

const addViewedBy = (req, res) => {
  if (!validId(req.body.id)) {
    return res.status(400).json({ error: 'id is required' });
  };
  if (!validId(req.body.viewerId)) {
    return res.status(400).json({ error: 'Viewer id is required' });
  }
  // SECURITY: a user may only record themselves as a viewer.
  if (sessionUserId(req) !== str(req.body.viewerId)) {
    return res.status(403).json({ error: 'Not allowed' });
  }
  const view = {user: str(req.body.viewerId) }
  return Messages.MessagesModel.findOneAndUpdate(
    {_id: str(req.body.id)},
    { $push: {viewedBy: view} },
    (err, success) => {
      if (err) {
        return res.status(400).json({error: 'Could Not Add Viewer'})
      }
      return res.json({data: success})
    }
  )
};

const addLikeToComment = (req, res) => {
  if (!validId(req.body.id)) {
    return res.status(400).json({ error: 'Messageid is required' });
  };
  if (!validId(req.body.commentId)) {
    return res.status(400).json({ error: 'Comment id is required' });
  }
 // const view = {user: req.body.viewerId }
  return Messages.MessagesModel.findOneAndUpdate(
    {
      '_id': str(req.body.id),
      'comments._id': str(req.body.commentId)
    },
    {$inc: {'comments.$.numberOfLikes': 1} },
    (err, success) => {
      if (err) {
        return res.status(400).json("Could Not Add Like")
      }
      return res.json({success: success})
    }
  )
};

const addTitles = (req, res) => {
  return Messages.MessagesModel.updateMany({},
    {$set: {title: "An inspirational bottle title"}},
    (err, result) => {
      if (err) {
        return res.json({'error': 'Could Not Add Titles'})
      }
      return res.json({'success': 'Titles Added'})
    }
  )
};

const addMessage = (req, res) => {
    const data  = req.body;

    if (!data.content) {
        return res.status(400).json({error: 'No content provided'})
    }
    if (!data.postedBy) {
      return res.status(400).json({error: 'No creator id provided'})
    }
    if (!data.title) {
      return res.status(400).json({error: 'No title provided'})
  }
    // SECURITY: postedBy must be the logged-in user, not whoever the client claims.
    const userId = sessionUserId(req);
    if (!userId || userId !== str(data.postedBy)) {
      return res.status(403).json({error: 'Not allowed to post as this user'})
    }
    const messageData = {
        content: str(data.content).slice(0, 5000),
        postedBy: mongoose.Types.ObjectId(userId),
        title: str(data.title).slice(0, 200) || "Bottle Title"
    }
    const newMessage = new Messages.MessagesModel(messageData);
    return newMessage.save()
        .then(() => {res.json({success:'Message Successfully Created', 'message': newMessage})})
        .catch(() => {res.status(400).json({error: 'Could Not Create Message'})})

}



const populateMessages = async (req,res) => {
    // SECURITY: this endpoint is public (the UI calls it when the shore is
    // empty). Only seed an empty collection so it can't be spammed to flood
    // the database with duplicate inserts.
    const existing = await Messages.MessagesModel.estimatedDocumentCount();
    if (existing > 0) {
      return getAllMessages(req, res);
    }

    const results = await axios.get("https://zenquotes.io/api/quotes");

    console.log(results.data.length);
    for (let i = 0; i < results.data.length; i++) {
        let r = results.data[i];
        const messageData = {
            content: r["q"],
            postedBy: mongoose.Types.ObjectId("6041b7d04586a8385c633438"),
            comments: [{
                text: 'What an inspirational quote',
                postedBy: mongoose.Types.ObjectId("6041b94b45661952d04f5794")
            }]
        }
        const newMessage = new Messages.MessagesModel(messageData);

        newMessage.save()
            .then(() => {console.log(`Message Successfully Created`)})
            .catch((err) => {
                //res.status(400).json({error: err.message})
                console.log(err)
            })
    }

    return getAllMessages(req, res);
}


module.exports = {
    getAllMessages,
    addMessage,
    populateMessages,
    getMessage,
    addComment,
    addViewedBy,
    addLikeToComment,
    addTitles
}
