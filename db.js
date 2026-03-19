const { MongoClient, MongoDBCollectionNamespace } = require('mongodb')

let dbConnection

module.exports = {
    connectToDb: (cb) => {
        MongoClient.connect('mongodb://127.0.0.1:27017/eduversity')
        .then((client) => {
            dbConnection = client.db()
            return cb()
        })
        .catch(err => {
            return cb(err)
        })
    },
    getDb: () => dbConnection
}