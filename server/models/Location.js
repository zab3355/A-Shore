const mongoose = require('mongoose')
const toCallback = require('./toCallback');
mongoose.Promise = global.Promise;

let LocationModel = {};
const SchemaTypes = mongoose.Schema.Types;

const LocationSchema = new mongoose.Schema({
    lng: {
        type:  SchemaTypes.Double
    },
    lat : {
        type: SchemaTypes.Double
    },
    city: {
        type: String
    },
    country: {
        type: String
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users'
    }
});

//getting all the messages
LocationSchema.statics.getAllLocations = (cb) => 
toCallback(LocationModel.find({}).populate('userId').lean(), cb)

LocationSchema.statics.getLocation = (id, cb) => {
    //the fields we are looking for
    const fields = {_id: id};
    toCallback(LocationModel.find(fields).populate('userId').lean(), cb)
};

LocationModel = mongoose.model('Location', LocationSchema);

module.exports = {
    LocationModel,
    LocationSchema
}