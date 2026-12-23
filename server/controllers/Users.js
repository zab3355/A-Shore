const crypto = require('crypto');
const mongoose = require('mongoose');
const where = require('where');

const models = require('../models');

const { Users, Location } = models;

// SECURITY: naive in-memory throttle for login attempts (per IP + username)
// so 6-char login codes cannot be brute-forced.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const loginAttempts = new Map();
const tooManyAttempts = (key) => {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.start > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > LOGIN_MAX_ATTEMPTS;
};

const getAllUsers = (req, res) => Users.UserModel.getAllUsers((err, docs) => {
  if (err || !docs) {
      console.log(err)
    return res.status(404).json({ error: 'No users Found' });
  }

  return res.json({data: docs});
});

const getUser = (req, res) => Users.UserModel.getUser((err, docs) => {
  if (!req.query.id) {
    return res.status(400).json({ error: 'id is required' });
  }
  return Users.UserModel.getUser(req.query.id, (err,doc) => {
    if (err || !docs) {
      console.log(err)
    return res.status(404).json({ error: `Could Not Find User with id ${req.query.id}` });
  }
  return res.json({data: docs});
});
});



const logout = (req, res) => {
  req.session.destroy();
  res.redirect('/');
};

const login = (request, response) => {
  // ?
  const req = request;
  const res = response;

  // casting our roles
  const username = `${req.body.username}`;
  const code = `${req.body.code}`;

  if (!username || !code) {
    return res.status(400).json({ error: 'User name and Login Code are required' });
  }

  if (tooManyAttempts(`${req.ip}|${username.toLowerCase()}`)) {
    return res.status(429).json({ error: 'Too many login attempts. Try again later.' });
  }

  return Users.UserModel.checkLogin(username, code, (err, account) => {
    if (err || !account) {
      return res.status(401).json({ error: 'Wrong username or code' });
    }
    // B storing data
    req.session.account = Users.UserModel.toAPI(account);

    return res.json(account);
  });
};

//https://www.programiz.com/javascript/examples/generate-random-strings
const generateString = (length) => {
  const characters ='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

  let result = '';
  const charactersLength = characters.length;
  // SECURITY: login codes are credentials — use a CSPRNG, not Math.random().
  for ( let i = 0; i < length; i++ ) {
      result += characters.charAt(crypto.randomInt(charactersLength));
  }

  return result;
}


const signup = (request, response) => {
    // ?
    const req = request;
    const res = response;

    // casting for security
    req.body.username = `${req.body.username}`;
    req.body.lat = `${req.body.lat}`;
    req.body.lng = `${req.body.lng}`;

    // validate
    if (!req.body.username) {
      return res.status(400).json({ error: 'Username is required' });
    }
    //username and code
    let data = {
        username: req.body.username,
        loginCode: generateString(6)
    }
    //if coords
    const lat = parseFloat(req.body.lat);
    const lng = parseFloat(req.body.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
        // SECURITY: previously this POSTed to `${req.protocol}://${req.get('host')}`,
        // letting a forged Host header point the server at any URL (SSRF) and
        // trust the attacker's response. Create the location directly instead.
        const newLocation = new Location.LocationModel({ lat, lng });
        return newLocation.save()
          .then((loc) => {
            data.locId = loc._id;
            return addUser(data, req, res);
          })
          .catch(() => res.status(400).json({ error: 'Invalid location' }));
    }
    //add no loc
    return addUser(data, req, res);

};

const addRelativeLocationUser = (req, res) => {
  if (!req.body.username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  // if (!req.body.city) {
  //   return res.status(400).json({ error: 'City is required' });
  // }
  if (!req.body.display_name) {
    return res.status(400).json({ error: 'State is required' });
  }
  if (!req.body.country) {
    return res.status(400).json({ error: 'Country is required' });
  }
  const geocoder = new where.Geocoder;

  geocoder.toPoint({
    //city: req.body.city,
    display_name: req.body.display_name,
    country_code: req.body.country
  }).then((points) => {
    req.body.lat = points[0].lat;
    req.body.lng = points[0].lon;
    return signup(req, res);
    //return res.json({data: points})
  }).catch((err) => {
    console.log(err)
    return res.status(500).json({error: 'Invalid Location. Please try again later'})
  })

};

const addUser  = (data, req, res) => {
  const newAccount = new Users.UserModel(data);

  newAccount.save()
  .then(() => {
    req.session.account = Users.UserModel.toAPI(newAccount);
    return res.json(newAccount);
  })
  .catch((err) => {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Username is taken' });
    }
    return res.status(400).json({ error: 'An error occured' });
  });
}

const changeUsername = async (req, res) => {
  const id = `${req.body.id || ''}`;
  const newUsername = `${req.body.newUsername || ''}`;
  if (!id) {
    return res.status(400).json({ error: 'User ID is required' });
  }
  if (!newUsername) {
    return res.status(400).json({ error: 'New username is required' });
  }
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  // SECURITY: previously anyone could rename ANY user by posting their id.
  // Only allow the logged-in user (from the server session) to rename themself.
  const sessionAccount = req.session && req.session.account;
  if (!sessionAccount || `${sessionAccount._id}` !== id) {
    return res.status(403).json({ error: 'Not allowed to update this user' });
  }

  try {
    const doc = await Users.UserModel.findOneAndUpdate(
      { _id: id },
      { username: newUsername },
      { new: true, runValidators: true },
    );
    if (doc) {
      req.session.account = Users.UserModel.toAPI(doc);
      return res.json({data: doc})
    }
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Username is taken' });
    }
  }
  return res.status(400).json({error: 'Unable to update username'})
}


module.exports = {
  login,
  logout,
  signup,
  getAllUsers,
  getUser,
  addRelativeLocationUser,
  changeUsername
};
