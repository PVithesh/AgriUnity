const fs       = require("fs");
const path     = require("path");
const crypto   = require("crypto");
const bcrypt   = require("bcryptjs");
const mongoose = require("mongoose");

const DATA_DIR  = path.join(__dirname, "data");
const DB_FILE   = path.join(DATA_DIR, "local_db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed data
const initialData = {
  users: [
    {
      _id: "660000000000000000000001",
      name: "Ramesh Patel",
      phone: "9876543210",
      email: "ramesh@example.com",
      location: "Telangana",
      role: "farmer",
      passwordHash: bcrypt.hashSync("password123", 10),
      isActive: true,
      createdAt: new Date().toISOString()
    }
  ],
  crops: [],
  groups: [
    {
      _id: "660000000000000000000010",
      name: "Warangal Chilli & Tomato Collective",
      crop: "tomato",
      location: "Warangal, Telangana",
      description: "Aggregating tomato and chilli harvest for direct sales to Hyderabad wholesale hypermarkets.",
      members: [
        { user: "660000000000000000000001", name: "Ramesh Patel", location: "Warangal", quantityKg: 4500, joinedAt: new Date().toISOString() },
        { user: "660000000000000000000002", name: "Venkat Rao", location: "Jangaon", quantityKg: 6200, joinedAt: new Date().toISOString() }
      ],
      totalQuantityKg: 10700,
      status: "open",
      maxMembers: 15,
      createdBy: "660000000000000000000001",
      createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString()
    },
    {
      _id: "660000000000000000000011",
      name: "Nashik Onion Producers Group",
      crop: "onion",
      location: "Nashik, Maharashtra",
      description: "Direct consignment group for Lasalgaon and Mumbai APMC traders.",
      members: [
        { user: "660000000000000000000003", name: "Balasaheb Shinde", location: "Niphad", quantityKg: 15000, joinedAt: new Date().toISOString() }
      ],
      totalQuantityKg: 15000,
      status: "open",
      maxMembers: 20,
      createdBy: "660000000000000000000003",
      createdAt: new Date(Date.now() - 3600000 * 24 * 7).toISOString()
    },
    {
      _id: "660000000000000000000012",
      name: "Nizamabad Soybean Alliance",
      crop: "soyabean",
      location: "Nizamabad, Telangana",
      description: "Aggregated soybean bulk lot to negotiate premium processing rates with oil mills.",
      members: [
        { user: "660000000000000000000004", name: "Srinivas Reddy", location: "Bodhan", quantityKg: 12000, joinedAt: new Date().toISOString() }
      ],
      totalQuantityKg: 12000,
      status: "open",
      maxMembers: 25,
      createdBy: "660000000000000000000004",
      createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString()
    }
  ],
  negotiations: []
};

function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
    }
  } catch (e) {
    console.error("[DB-Store] Error reading local db:", e.message);
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), "utf-8");
  return initialData;
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("[DB-Store] Error writing local db:", e.message);
  }
}

function generateId() {
  return crypto.randomBytes(12).toString("hex");
}

let mongoConnected = false;

function isMongoActive() {
  return mongoConnected;
}

function setMongoActive(active) {
  mongoConnected = !!active;
}

function matchQuery(doc, query) {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, val] of Object.entries(query)) {
    if (key === "$or" && Array.isArray(val)) {
      if (!val.some(subQ => matchQuery(doc, subQ))) return false;
      continue;
    }
    if (key === "_id") {
      if (String(doc._id) !== String(val)) return false;
    } else if (key === "members.user") {
      const members = doc.members || [];
      if (!members.some(m => String(m.user) === String(val))) return false;
    } else if (val && typeof val === "object" && val.$regex) {
      const re = new RegExp(val.$regex, val.$options || "i");
      if (!re.test(String(doc[key] || ""))) return false;
    } else if (String(doc[key]) !== String(val)) {
      return false;
    }
  }
  return true;
}

function wrapDoc(collectionName, raw, schemaType) {
  const doc = { ...raw };
  
  doc.save = async function() {
    const db = readDb();
    const list = db[collectionName] || [];
    const idx = list.findIndex(d => String(d._id) === String(doc._id));
    
    // Hash password if needed
    if (schemaType === "user" && doc.passwordHash && !doc.passwordHash.startsWith("$2a$") && !doc.passwordHash.startsWith("$2b$")) {
      doc.passwordHash = await bcrypt.hash(doc.passwordHash, 10);
    }
    
    const plain = { ...doc };
    delete plain.save;
    delete plain.comparePassword;
    delete plain.select;
    delete plain.populate;
    delete plain.toJSON;

    if (idx >= 0) {
      list[idx] = plain;
    } else {
      list.push(plain);
    }
    db[collectionName] = list;
    writeDb(db);
    return doc;
  };

  doc.select = function() {
    return doc;
  };

  doc.populate = function() {
    return doc;
  };

  if (schemaType === "user") {
    if (doc.isActive === undefined) doc.isActive = true;
    doc.comparePassword = async function(plaintext) {
      return bcrypt.compare(plaintext, doc.passwordHash || "");
    };
    doc.toJSON = function() {
      const copy = { ...doc };
      delete copy.passwordHash;
      delete copy.save;
      delete copy.comparePassword;
      delete copy.select;
      delete copy.populate;
      delete copy.toJSON;
      return copy;
    };
  }

  doc.deleteOne = async function() {
    const db = readDb();
    const list = db[collectionName] || [];
    const idx = list.findIndex(d => String(d._id) === String(doc._id));
    if (idx >= 0) {
      list.splice(idx, 1);
      db[collectionName] = list;
      writeDb(db);
    }
    return { acknowledged: true, deletedCount: idx >= 0 ? 1 : 0 };
  };

  return doc;
}

function makeSingleDocQuery(collectionName, schemaType, query) {
  const queryObj = {
    _query: query,
    _selected: null,
    select(fields) {
      this._selected = fields;
      return this;
    },
    populate() {
      return this;
    },
    then(resolve, reject) {
      try {
        const db = readDb();
        const list = db[collectionName] || [];
        const item = list.find(doc => matchQuery(doc, this._query));
        if (!item) return resolve(null);
        const wrapped = wrapDoc(collectionName, item, schemaType);
        resolve(wrapped);
      } catch (e) {
        if (reject) reject(e);
      }
    }
  };
  return queryObj;
}

function makeMultiDocQuery(collectionName, schemaType, query) {
  const queryObj = {
    _query: query,
    _sortSpec: null,
    _limitCount: null,
    select() {
      return this;
    },
    populate() {
      return this;
    },
    sort(sortSpec) {
      this._sortSpec = sortSpec;
      return this;
    },
    limit(n) {
      this._limitCount = n;
      return this;
    },
    then(resolve, reject) {
      try {
        const db = readDb();
        const list = db[collectionName] || [];
        let results = list.filter(doc => matchQuery(doc, this._query));
        if (this._sortSpec && this._sortSpec.createdAt === -1) {
          results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        if (this._limitCount) {
          results = results.slice(0, this._limitCount);
        }
        resolve(results.map(doc => wrapDoc(collectionName, doc, schemaType)));
      } catch (e) {
        if (reject) reject(e);
      }
    }
  };
  return queryObj;
}

function createLocalModel(collectionName, schemaType) {
  return {
    findOne(query = {}) {
      return makeSingleDocQuery(collectionName, schemaType, query);
    },

    findById(id) {
      return makeSingleDocQuery(collectionName, schemaType, { _id: String(id) });
    },

    find(query = {}) {
      return makeMultiDocQuery(collectionName, schemaType, query);
    },

    async findByIdAndDelete(id) {
      const db = readDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => String(doc._id) === String(id));
      if (idx === -1) return null;
      const [deleted] = list.splice(idx, 1);
      writeDb(db);
      return wrapDoc(collectionName, deleted, schemaType);
    },

    async deleteOne(query = {}) {
      const db = readDb();
      const list = db[collectionName] || [];
      const idx = list.findIndex(doc => matchQuery(doc, query));
      if (idx === -1) return { acknowledged: true, deletedCount: 0 };
      list.splice(idx, 1);
      writeDb(db);
      return { acknowledged: true, deletedCount: 1 };
    },

    async create(data) {
      const db = readDb();
      if (!db[collectionName]) db[collectionName] = [];
      const newDoc = {
        _id: data._id || generateId(),
        ...data,
        createdAt: data.createdAt || new Date().toISOString()
      };
      if (schemaType === "negotiation") {
        newDoc.status = newDoc.status || "active";
        newDoc.messages = newDoc.messages || [];
      } else if (schemaType === "group") {
        newDoc.status = newDoc.status || "open";
        newDoc.members = newDoc.members || [];
        newDoc.totalQuantityKg = newDoc.totalQuantityKg || 0;
      } else if (schemaType === "user") {
        newDoc.isActive = newDoc.isActive !== undefined ? newDoc.isActive : true;
        newDoc.role = newDoc.role || "farmer";
        if (newDoc.passwordHash && !newDoc.passwordHash.startsWith("$2a$") && !newDoc.passwordHash.startsWith("$2b$")) {
          newDoc.passwordHash = await bcrypt.hash(newDoc.passwordHash, 10);
        }
      }
      db[collectionName].push(newDoc);
      writeDb(db);
      return wrapDoc(collectionName, newDoc, schemaType);
    }
  };
}

const localModels = {
  User: createLocalModel("users", "user"),
  Crop: createLocalModel("crops", "crop"),
  Group: createLocalModel("groups", "group"),
  Negotiation: createLocalModel("negotiations", "negotiation")
};

function bindModel(name, MongooseModel) {
  const localModel = localModels[name];
  
  function ModelConstructor(data) {
    if (isMongoActive()) {
      return new MongooseModel(data);
    }
    const schemaType = name.toLowerCase();
    const doc = {
      _id: generateId(),
      ...data,
      createdAt: new Date().toISOString()
    };
    if (schemaType === "user") {
      doc.isActive = doc.isActive !== undefined ? doc.isActive : true;
      doc.role = doc.role || "farmer";
    } else if (schemaType === "group") {
      doc.status = doc.status || "open";
      doc.members = doc.members || [];
      doc.totalQuantityKg = doc.totalQuantityKg || 0;
    } else if (schemaType === "negotiation") {
      doc.status = doc.status || "active";
      doc.messages = doc.messages || [];
    }
    return wrapDoc(schemaType + "s", doc, schemaType);
  }

  return new Proxy(ModelConstructor, {
    get(target, prop) {
      if (isMongoActive()) {
        return MongooseModel[prop];
      }
      if (prop in localModel) {
        return localModel[prop];
      }
      return target[prop];
    }
  });
}

async function connectDB(mongoUri) {
  try {
    console.log("[DB] Attempting MongoDB connection (timeout: 2500ms)...");
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
    setMongoActive(true);
    console.log("[DB] Real MongoDB connected successfully at:", mongoUri);
    return true;
  } catch (err) {
    if (process.env.NODE_ENV === "production") {
      console.error(`[DB FATAL] MongoDB connection failed in production: ${err.message}`);
      throw new Error(`[DB FATAL] MongoDB connection failed: ${err.message}. Refusing to fall back to ephemeral local storage in production mode.`);
    }
    setMongoActive(false);
    console.log("[DB] Notice: MongoDB not reachable locally (" + err.message + ").");
    console.log("[DB] Automatically running in resilient local JSON storage mode (" + DB_FILE + ").");
    console.log("[DB] Seeded initial data: Demo user (phone: 9876543210 / pass: password123), active farmer groups.");
    return false;
  }
}

module.exports = {
  connectDB,
  isMongoActive,
  setMongoActive,
  bindModel,
  localModels
};
