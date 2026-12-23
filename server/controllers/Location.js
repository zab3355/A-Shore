const axios = require('axios').default;
const mongoose = require('mongoose');
const where = require('where');

const models = require('../models');
const { Location } = models;


const getAllLocations = (req, res) => Location.LocationModel.getAllLocations((err, docs) => {
    if (err || !docs) {
        console.log(err)
      return res.status(404).json({ error: 'No Locations Found' });
    }

    return res.json({data: docs});
});

const addLocation = (req, res) => {
    let data  = req.body || {};

    // Legacy clients sent a JSON string as the sole form key. Parse it
    // defensively: malformed input used to throw and leak a stack trace.
    const keys = Object.keys(data);
    if (keys.length === 1 && keys[0].startsWith('{')) {
        try {
            data = JSON.parse(keys[0]);
        } catch (e) {
            return res.status(400).json({error: 'Invalid body'});
        }
    }

    if (!data.lng || !data.lat) {
        return res.status(400).json({error: 'Missing paramaters'})
    }
    const lat = parseFloat(data.lat);
    const lng = parseFloat(data.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return res.status(400).json({error: 'Invalid coordinates'})
    }
    const locationData = {
        lat,
        lng,
        city: data.city === undefined ? undefined : `${data.city}`.slice(0, 100),
        country: data.country === undefined ? undefined : `${data.country}`.slice(0, 100)
    }
    const newLocation = new Location.LocationModel(locationData);
    return newLocation.save()
        .then(() => {res.json({success:'Location Successfully Created', location: newLocation})})
        .catch(() => {res.status(400).json({error: 'Could Not Create Location'})})
}

const populateLocations = async (req, res) => {
    const messages = await axios.get('https://the-shore.herokuapp.com/api/getMessages');
    //console.log(messages.data)
    const geocoder = new where.Geocoder;

    messages.data.data.forEach( async (e) => {
        // const pt = new where.Point(parseFloat(coordArray[0]),parseFloat(coordArray[1]));
        // geocoder.fromPoint(pt).then((loc) => {
        //     console.log(loc.address);
        // })
        const locData = {
            lat: (Math.random() * 185) - 100,
            lng: (Math.random() * 200) - 100,
            muserId: mongoose.Types.ObjectId(e._id)
        }
        const newLocation = new Location.LocationModel(locData);
        console.log(newLocation)
        newLocation.save()
        .then(() => {console.log(`Location Successfully Created`)})
        .catch((err) => {
            //res.status(400).json({error: err.message})
            console.log(err)
        })
    });

   // return res.json({test: 'hi'})
   return res.redirect('/api/getLocations')
};

const getLocation = (req, res) => {
  if (!mongoose.isValidObjectId(`${req.query.id || ''}`)) {
    return res.status(400).json({ error: 'valid id is required' });
  }
  return Location.LocationModel.getLocation(`${req.query.id}`, (err,doc) => {
    if (err || !doc) {
      return res.status(404).json({ error: 'Could Not Find Location' });
    }
    return res.json({ data: doc });
  });
};

module.exports = {
    getAllLocations,
    addLocation,
    populateLocations,
    getLocation
}
