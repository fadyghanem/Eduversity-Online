const express = require('express')
const { ObjectId } = require('mongodb')
const mongo = require('mongodb')
const { connectToDb, getDb } = require('./db')
const session = require('express-session')
const {v4: uuidv4} = require('uuid')
const flash = require('connect-flash')

const tools = require('./func')

const crypto = require('crypto');
const path = require('path');

/* multer is for uploading data(mostly files in this case) via form */
const multer = require('multer');
const fs = require('fs');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
/*  */

/* 
const nodemailer = require("nodemailer");
// Import NodeMailer (after npm install)
 */

let db

const app = express()
app.set('view engine', 'ejs')

app.use(express.static(path.join(__dirname, '/public')));
app.use(express.urlencoded())
app.use(express.json());
app.use(session({
    secret: uuidv4(),
    resave: 'false',
    saveUninitialized: 'true'
}))

//app.use(methodOverride('_method'))

app.use(flash())

var sessions = {}

/* connecting to database */

connectToDb((err) => {
    if(!err){
        app.listen(3000, () => {
        console.log('app listening on port 3000')
        })
        db = getDb()
    }
    console.log(err + " = err")
})


app.get('/', async(req, res) => {

    res.render('login', {
        title: 'eduversity',
        msg: req.flash('msg')
    })
    
})


/* 
app.get('/reset', async(req, res) => {
    async function main() {
        // Async function enables allows handling of promises with await
        
          // First, define send settings by creating a new transporter: 
          let transporter = nodemailer.createTransport({
            host: "smtp.gmail.com", // SMTP server address (usually mail.your-domain.com)
            port: 465, // Port for SMTP (usually 465)
            secure: true, // Usually true if connecting to port 465
            auth: {
              user: "my.eduversity.mailer@gmail.com", // Your email address
              pass: "EduOnline1", // Password (for gmail, your app password)
              // ⚠️ For better security, use environment variables set on the server for these values when deploying
            },
          });
          
          // Define and send message inside transporter.sendEmail() and await info about send from promise:
          let info = await transporter.sendMail({
            from: '"You" <my.eduversity.mailer@gmail.com>',
            to: "killerx613@gmail.com",
            subject: "Testing, testing, 123",
            html: `
            <h1>Hello there</h1>
            <p>Isn't NodeMailer useful?</p>
            `,
          });
        
          console.log(info.messageId); // Random ID generated after successful send (optional)
        }
        
        main()
        .catch(err => console.log(err));
})
 */

/* if logged in */

app.get('/account', async(req, res) =>{
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.redirect('/')
    }
    else
    {
        res.render('profile', {
        title: 'task manager',
        user: await findDoc('users', '_id', new ObjectId(sessions.user_id))
    })
    }
    
})



app.post('/change', async(req, res) =>{
    let data = req.body
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        let user =  await findDoc('users', '_id', new ObjectId(sessions.user_id))
        if(user.password != data.oldpass)
        {
            res.json({res: 'wrong password!'})
        }
        else if(tools.valpass(data.newpass))
        {
            db.collection('users').updateOne({'_id':new ObjectId(sessions.user_id)}, {$set: {password : data.newpass}}, {w:1}, function(err, result){
                console.log(result + "this is result");
                res.json({res: result})
            })
            res.json({res: 'password changed successfully!'})
        }
        else
        {
            res.json({res: 'new password contains illegal characters!'})
        }
    }
    
})



app.get('/coursePage/:id/students', async(req, res) => {

    
    let data = req.params
    sessions.course_id = data.id
    
    async function getCourse()
    {   
        
        let course = await findDoc('courses', '_id', new ObjectId(data.id))
        let enrollments = await findMultiDoc('enrollments', 'course_id', data.id)
        const result = await findDoc("instructors", "user_id", sessions.user_id)

        if(result && result._id == course.instructor_id)
        {
            const promises = enrollments.map(async enrollment => {
            let temp = await findDoc('users', '_id', new ObjectId(enrollment.user_id))
            let student = {
                id: temp._id.toString(),
                name: temp.firstname + " " + temp.lastname
            }
            return student;
          });
      
          const users = await Promise.all(promises);
          const students = users.filter(user => user !== null);

          console.log(students);
            res.render('instCourseStudents', {
                title: 'task manager',
                //msg: req.flash('msg'),
                students: students,
                course: course
            })
        }
        else
        {
            res.redirect('/home')
        }
        
    }
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.redirect('/')
    }
    else
    {
        getCourse()
    }
    
})


app.post('/getsubmissions', (req, res) => {
    async function getSubs()
    {
        console.log(req.body);
        let subs = await findMultiDoc('submissions', 'student_id', req.body.user_id)

        let filtered = []

        subs.forEach(sub => {
            if(sub.course_id == req.body.course_id)
            {
                filtered.push(sub)
            }
        })

        res.json({res: filtered})
    }
    getSubs()
})


app.post('/grade', (req, res) => {
    async function grade()
    {
        console.log(req.body);

        db.collection('submissions').updateOne({'_id':new ObjectId(req.body.submission_id)}, {$set: {grade : req.body.grade}}, {w:1}, function(err, result){
            console.log(result);
        })
    }
    grade()
})


app.get('/courseCreate', (req, res) =>{
    async function init()
    {
        if(sessions.user_id == undefined || sessions.user_id == '')
        {
            res.redirect('/')
        }
        else
        {
            const result = await findDoc("instructors", "user_id", sessions.user_id)
            if(result)
            {
                res.render('courseCreate', {
                    title: 'task manager',
                    msg: req.flash('msg')
                })
            }
            else
            {
                res.redirect('/uploads')
            }
        }
    }
    init()
})




app.post('/addQuestion', (req, res) => {
    // Access the variable sent from the client
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        const messageFromClient = req.body;
  
        // Do something with the variable (e.g., log it)
        console.log('Message from client:', messageFromClient);
        console.log(sessions.course_id);

        let questionObj = 
        {
            course_id: sessions.course_id,
            user_id: sessions.user_id,//sessions.user_id
            user_name: sessions.user_name,//sessions.user_name
            title: messageFromClient.title,
            description: messageFromClient.description,
            date: "date",
            status: "not solved"
        }
    
        insertDoc('forum_questions', questionObj)
        // Send a response back to the client
        res.json({ res: 'success'});
    }
});


  app.post('/addAnswer', (req, res) => {

    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        // Access the variable sent from the client
        const messageFromClient = req.body;
    
        // Do something with the variable (e.g., log it)
        console.log('Message from client:', messageFromClient);
        console.log(sessions.question_id);
        console.log(sessions.course_id);

        let answerObj = 
        {
            question_id: sessions.question_id,
            user_id: sessions.user_id,//sessions.user_id
            user_name: sessions.user_name,//sessions.user_name
            description: messageFromClient.description,
            date: "date",
            status: "not reviewed"
        }
    
        insertDoc('forum_answers', answerObj)
        // Send a response back to the client
        res.json({ res: 'success', message: 'Variable received by server' });
    }
});


app.post('/updateAnswer', (req, res) => {
    const change = req.body.change;
    const id = req.body.id;
    console.log(req.body);
    if(change == 'c'){
        db.collection('forum_answers').updateOne({'_id':new ObjectId(id)}, {$set: {status : 'correct'}}, {w:1}, function(err, result){
            console.log(result);
        })
    }
    else if(change == 'w'){
        db.collection('forum_answers').updateOne({'_id':new ObjectId(id)}, {$set: {status : 'wrong'}}, {w:1}, function(err, result){
            console.log(result);
        })
    }
    else if(change == 'd')
    {
        db.collection('forum_answers').deleteOne({'_id': new ObjectId(id)})
    }
});

app.post('/updateQuestion', (req, res) => {
    const change = req.body.change;
    const id = req.body.id;
    console.log(req.body);
    if(change == 's'){
        db.collection('forum_questions').updateOne({'_id':new ObjectId(id)}, {$set: {status : 'solved'}}, {w:1}, function(err, result){
            console.log(result);
        })
    }
    else if(change == 'n'){
        db.collection('forum_questions').updateOne({'_id':new ObjectId(id)}, {$set: {status : 'not solved'}}, {w:1}, function(err, result){
            console.log(result);
        })
    }
    else if(change == 'd')
    {
        db.collection('forum_questions').deleteOne({'_id': new ObjectId(id)})
    }
});

app.post('/updateReview', (req, res) => {
    const id = req.body.id;
    console.log(req.body);

    db.collection('reviews').deleteOne({'_id': new ObjectId(id)})
});


app.get('/coursePage/:id/forums', async(req, res) => {

    let data = req.params
    async function getCourse()
    {
        let course = await findDoc('courses', '_id', new ObjectId(data.id))
        let questions = await findMultiDoc('forum_questions', 'course_id', data.id)

        sessions.course_id = data.id


        const result = await findDoc("instructors", "user_id", sessions.user_id)
            if(result && result._id == course.instructor_id)
            {
                res.render('forums', {
                    title: 'task manager',
                    //msg: req.flash('msg'),
                    questions: questions,
                    course: course,
                    permissions: true
                })
            }
            else
            {
                res.render('forums', {
                    title: 'task manager',
                    //msg: req.flash('msg'),
                    questions: questions,
                    course: course,
                    permissions: false
                })
            }
    }
    getCourse()
  
})


app.get('/coursePage/:id/reviews', async(req, res) => {

    let data = req.params
    async function getCourse()
    {
        let course = await findDoc('courses', '_id', new ObjectId(data.id))
        let reviews = await findMultiDoc('reviews', 'course_id', data.id)

        sessions.course_id = data.id


        let instId = await findDoc('instructors', '_id', new ObjectId(course.instructor_id))
        
        let role

        //console.log(instId);
        console.log(sessions);
        if(sessions.role == 'admin')
        {
            role = 'admin'
        }
        else if(instId && instId.user_id == sessions.user_id)
        {
            role = 'instructor'
        }
        else
        {
            role = "viewer"
        }

        console.log(role);
        
        res.render('reviews', {
            title: 'task manager',
            //msg: req.flash('msg'),
            reviews: reviews,
            role: role,
            course: course
        })
    }
    getCourse()
  
})

app.post('/submitAssignment/:section_num/:assignment_num', upload.any(), (req, res) =>{
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.redirect('/')
    }
    else
    {
        console.log(req.files);
        let data = req.params
        let file = req.files[0]
        console.log(data);
        let id = new ObjectId()
        let subObj = {
            _id: id ,
            student_id: sessions.user_id,
            student_name: sessions.username,
            course_id: sessions.course_id,
            section_num: parseInt(data.section_num),
            assignment_num: parseInt(data.assignment_num),
            grade: '0',
            subpath: 'uploads/' + id.toString() + '/' + file.originalname
        }

        console.log(path.extname(file.originalname));
        if(path.extname(file.originalname) != '.docx' && path.extname(file.originalname) != '.pdf' && path.extname(file.originalname) != '.doc')
        {
            res.status(201).send('File was not uploaded wrong file extension');
        }
        else
        {
            try {
                // Get file details from the request
                const { originalname, buffer } = file;
            
                // Specify the destination folder
                const destinationFolder = path.join(__dirname + '/public', 'uploads/' + id);
            
                console.log(destinationFolder);
                console.log(sessions);
                // Create the destination folder if it doesn't exist
                if (!fs.existsSync(destinationFolder)) {
                fs.mkdirSync(destinationFolder);
                }
            
                // Specify the destination path for the uploaded file
                const destinationPath = path.join(destinationFolder, originalname);
            
                // Write the file to the destination path
                fs.writeFileSync(destinationPath, buffer);

                insertDoc('submissions', subObj)
            
                res.redirect('/coursePage/' + sessions.course_id + '/learn')
                //res.status(201).send('File uploaded and copied successfully');
            } catch (error) {
                console.error(error);
                //res.status(500).send('Internal Server Error');
            }
        }

    }
})

app.post('/addReview', (req, res) => {
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        // Access the variable sent from the client
        const messageFromClient = req.body;
    
        // Do something with the variable (e.g., log it)
        console.log('Message from client:', messageFromClient);
        console.log(sessions.course_id);

        let reviewObj = 
        {
            course_id: sessions.course_id,
            user_id: sessions.user_id,
            user_name: sessions.user_name,
            rating: messageFromClient.rating,
            description: messageFromClient.description,
            date: "date"
        }
    
        insertDoc('forum_questions', reviewObj)
        // Send a response back to the client
        res.json({ res: 'success', message: 'Variable received by server' });
    }
});


app.get('/coursePage/:id/forums/question/answers/:Qid', async(req, res) => {
    let data = req.params
    console.log(data);
    sessions.question_id = data.Qid
    async function getCourse()
    {
        let course = await findDoc('courses', '_id', new ObjectId(data.id))
        let answers = await findMultiDoc('forum_answers', 'question_id', data.Qid)
        let question = await findDoc('forum_questions', '_id', new ObjectId(data.Qid))
        
        const result = await findDoc("instructors", "user_id", sessions.user_id)
            if(result && result._id == course.instructor_id)
            {
                res.render('answers', {
                    title: 'task manager',
                    //msg: req.flash('msg'),
                    answers: answers,
                    question: question,
                    permissions: true
                })
            }
            else
            {
                res.render('answers', {
                    title: 'task manager',
                    //msg: req.flash('msg'),
                    answers: answers,
                    question: question,
                    permissions: false
                })
            }
    }
    getCourse()
  
})

app.get('/coursePage/:id/learn', (req, res) => {
    async function getCourse()
    {
        if(sessions.user_id == undefined || sessions.user_id == '')
        {
            res.redirect('/')
        }
        else
        {
            let data = req.params
            sessions.course_id = data.id
            console.log(sessions);


            let enr = await findMultiDoc('enrollments', 'user_id', sessions.user_id)
            let course = await findDoc('courses', '_id', new ObjectId(sessions.course_id))
            let subs = await findMultiDoc('submissions', 'student_id', sessions.user_id)

            let len = course.material.length
            let sec = []
            for(let i = 0; i < len; i++)
            {
                let assignment = []
                for(let j = 0; j < course.material[i].section_assignment_num; j++)
                {
                    assignment.push('-1')
                }
                sec.push(assignment)
            }
            console.log(sec);
            subs.forEach(sub => {
                if (sub.course_id == sessions.course_id)
                {
                    sec[sub.section_num][sub.assignment_num] = sub.grade
                }
            })
            console.log(sec);
            let result = false
            enr.forEach(enrollment => {
                result = result || enrollment.course_id == sessions.course_id
            })

            //result = true
            if(result)
            {
                res.render('coursePage', {
                title: 'task manager',
                msg: req.flash('msg'),
                course: course,
                submissions: sec
            })
            }
            else
            {
                res.redirect("/coursePage/" + sessions.course_id)
            }
        }
        
    }
    getCourse()
})

app.get('/coursePage/:id/purchase', (req, res) => {
    async function getCourse()
    {
        if(sessions.user_id == undefined || sessions.user_id == '')
        {
            res.redirect('/')
        }
        else
        {
            let data = req.params
            sessions.course_id = data.id

            let enr = await findMultiDoc('enrollments', 'user_id', sessions.user_id)

            let result = false
            enr.forEach(enrollment => {
                result = result || enrollment.course_id == sessions.course_id
            })
            console.log(result);

            if(result)
            {
                res.redirect("/coursePage/" + sessions.course_id)
            }
            else
            {
                res.render('payment', {
                    title: 'task manager',
                    msg: req.flash('msg'),
                    course: await findDoc('courses', '_id', new ObjectId(sessions.course_id))
                })
                
            }
        }
    }
    getCourse()
})

app.post('/pay', (req, res) => { 
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        let details = req.body
        let id = new ObjectId()
        let paymentDetails = {
            _id: id,
            method: 'paypal',
            account: details.account,
            password: details.password,
            amount: details.price
        }
        console.log(paymentDetails);

        let enrollment = {
            user_id: sessions.user_id,
            course_id: sessions.course_id,
            payment_id: id.toString(),
            date: 'will see this later'
        }

        console.log(enrollment);
        
        insertDoc('payments', paymentDetails)
        insertDoc('enrollments', enrollment)
        res.json({res: 'success'})
    }
})



app.get('/coursePage/:id', (req, res) => {
    let obj
    let status = false
    
    async function c()
    {
        let data = req.params
        sessions.course_id = data.id
        obj = await findDoc("courses", "_id", new ObjectId(data.id))


        let all = await findMultiDoc('enrollments', "user_id", sessions.user_id)
            
        for(let enrollment of all)
        {
            if(enrollment.course_id == obj._id.toString())
                status = status || true
            else
                status = status || false
        }

        let instId = await findDoc('instructors', '_id', new ObjectId(obj.instructor_id))

        console.log(instId);

        if(instId && instId.user_id == sessions.user_id)
        {
            res.render('coursePage1', {
                title: 'task manager',
                course: obj,
                msg: req.flash('msg'),
                inst: true
            })
        }
        else if(status)
        {
            res.redirect("/coursePage/" + sessions.course_id + "/learn")
        }
        else
        {
            res.render('coursePage1', {
                title: 'task manager',
                course: obj,
                msg: req.flash('msg'),
                inst: false
            })
        } 
    }
    c()
})


/*  */
app.post('/upload', upload.single('file'), (req, res) => {
    try {
      // Get file details from the request
      const { originalname, buffer } = req.file;
  
      // Specify the destination folder
      const destinationFolder = path.join(__dirname + '/public', 'uploads');
  
      console.log(destinationFolder);
      console.log(sessions);
      // Create the destination folder if it doesn't exist
      if (!fs.existsSync(destinationFolder)) {
        fs.mkdirSync(destinationFolder);
      }
  
      // Specify the destination path for the uploaded file
      const destinationPath = path.join(destinationFolder, originalname);
  
      // Write the file to the destination path
      fs.writeFileSync(destinationPath, buffer);
  
      res.status(201).send('File uploaded and copied successfully');
    } catch (error) {
      console.error(error);
      res.status(500).send('Internal Server Error');
    }
  });
/*  */

app.get('/signup', (req, res) => {
    res.render('signup', {
        title: 'task manager',
        msg: req.flash('msg')
    })
})

app.post('/signup', (req, res) => {
    const data = req.body
    
    if( data.firstname == '' || 
        data.lastname == '' || 
        data.username == '' || 
        data.email == '' || 
        data.password == '' || 
        data.confirm == '')

        {
            req.flash('msg', 'missing credintials.')
            res.redirect("/signup")
        }
    else if(tools.validateDetails(data.username, data.password, data.email, data.confirm, data.firstname, data.lastname))
    {
        init()
    }
    else
    {
        req.flash('msg', 'dont enter weird characters, (aside from email) only letters and numbers please.')
        res.redirect("/signup")
    }

    async function init()
    {
        const email = await findDoc("users", "email", data.email)
        const user = await findDoc("users", "username", data.username)
        if(user)
        {
            req.flash('msg', "username already in use.")
            res.redirect("/signup")
        }
        if(email)
        {
            req.flash('msg', "email already in use.")
            res.redirect("/signup")
        }

        let details = {
            firstname: data.firstname,
            lastname: data.lastname,
            email: data.email,
            role: 'student',
            username: data.username,
            password: data.password
        }

        insertDoc('users', details)

        req.flash('msg', "account was created successfully.")
        res.redirect("/")
    }

})

app.get('/home', (req, res) => {  
    res.render('home', {
        title: 'task manager',
        data: sessions
    })
})



/* LOGIN  */
app.post('/login', (req, res) =>{
    const data = req.body

    async function init()
    {
        const result = await findDoc("users", "username", data.username)
        if(result)
        {
            if(data.password == result.password)
            {
                sessions.user_id = result._id.toString()
                sessions.firstname = result.firstname
                sessions.lastname = result.lastname
                sessions.email = result.email
                sessions.role = result.role
                sessions.user_name = result.firstname + " " + result.lastname
                res.redirect("/home")
            }
            else
            {
                req.flash('msg', 'incorrect password.')
                res.redirect("/")
            }
        }
        else
        {
            req.flash('msg', 'account was not found.')
            res.redirect("/")
        }
    }
    init()
})
/* ____________________________________________________ */


/*  
    find document 
    by giving the function a collection, key and a value as parameters
    the function will return the document if the document was found,
    and false if the document was not found
*/
function findDoc(collection, key, value)
{
    return new Promise(resolve => {
        var find = {}
        find[key] = {$exists: true, $in: [value]}

        db.collection(collection)
        .findOne(find)
        .then(doc => {
            if(doc != null)
            {
                resolve(doc)
            }
            else
            {
                resolve(false)
            }
        })
        .catch(err=>{
            console.log(err)
        })
    })
}
/* ____________________________________________________ */


/*  
    find multi document 
    by giving the function a collection, key and a value as parameters
    the function will return documents that has the same key and value.
*/
function findMultiDoc(collection, key, value)
{
    return new Promise(resolve => {
        var find = {}
        if(key != undefined && value != undefined)
            find[key] = {$exists: true, $in: [value]}
        let documents = []

        db.collection(collection)
        .find(find)
        .sort()
        .forEach(document => documents.push(document))
        .then(()=>{
            resolve(documents)
        })
    })
}

/* ____________________________________________________ */

/*  
    find some document 
    by giving the function a from, collection, key and a value as parameters
    the function will return 2 documents that has the same key and value and that come after the "from" param.
*/
function findSomeDoc(from, collection, key, value)
{
    console.log(key)
    console.log(value)
    return new Promise(resolve => {
        const booksPerPage = 2
        var find = {}
        if(key != undefined && value != undefined)
            find[key] = {$exists: true, $in: [value]}
        let documents = []

        db.collection(collection)
        .find(find)
        .sort()
        .skip(from * booksPerPage)
        .limit(booksPerPage)
        .forEach(document => documents.push(document))
        .then(()=>{
            resolve(documents)
        })
    })
}

/* ____________________________________________________ */

/*  
    find some document 
    by giving the function a from, collection, key and a value as parameters
    the function will return 2 documents that has the same key and value and that come after the "from" param.
*/
function findSomeDocForArray(from, collection, key, value)
{
    console.log(key)
    console.log(value)
    return new Promise(resolve => {
        const booksPerPage = 2
        var find = {}
        if(key != undefined && value != undefined)
            find[key] = value
        let documents = []

        db.collection(collection)
        .find(find)
        .sort()
        .skip(from * booksPerPage)
        .limit(booksPerPage)
        .forEach(document => documents.push(document))
        .then(()=>{
            resolve(documents)
        })
    })
}

/* ____________________________________________________ */

/*  
    find document 
    by giving the function a collection, key and a value as parameters
    the function will return the document if the document was found,
    and false if the document was not found
*/
function insertDoc(collection, doc)
{
    return new Promise(resolve => {

        db.collection(collection)
        .insertOne(doc)
        .then(() =>{
            console.log("suc")
            resolve('success')
        })
        .catch(err=>{
            console.log(err)
        })
    })
}
/* ____________________________________________________ */


app.get('/getcourses', (req, res) => {
    async function init()
    {
        const result = await findSomeDoc(req.query.from,  "courses")
        res.status(200).json(result)
    }
    
    init()
})

app.get('/getreviews', (req, res) => {
    async function init()
    {
        const result = await findSomeDoc(req.query.from,  "reviews")
        res.status(200).json(result)
    }
    
    init()
})

app.get('/getCategory', (req, res) => {

    console.log(req.query.category + "Dasdfasd")
    async function init()
    {
        const result = await findSomeDocForArray(req.query.from, "courses", "category", req.query.category)
        res.status(200).json(result)
    }
    
    init()
})

app.get('/logout',(req,res) => {
    req.session.destroy();
    res.redirect('/');
});

app.post('/tasks', (req, res)=>{

    db.collection('instructors')
    .findOne({user_id: sessions.user_id})
    .then(doc => {
        if(doc != null)
        {

            let courses = []
            db.collection('courses')
            .find({instructor_id: doc._id.toString()})
            .sort()
            .forEach(course => courses.push(course))
            .then(()=>{
                console.log(courses)
            })
        }
    })
    res.render('tasks', {
        title: 'task manager',
        data: sessions,
        tasks: 
                    [
                        {
                            name: "eat",
                            state: "not done",
                            describtion: "hello, go eat"
                        }
                    ]
    })
})



app.get('/uploads', (req, res)=>{

    async function init()
    {
        if(sessions.user_id == undefined || sessions.user_id == '')
        {
            res.redirect('/')
        }
        else
        {
            const result = await findDoc("instructors", "user_id", sessions.user_id)
            if(result)
            {
                let courses = await findMultiDoc('courses', "instructor_id", result._id.toString())
                if(courses)
                {
                    res.render('uploads', {
                        title: 'task manager',
                        data: sessions,
                        courses: courses
                    })
                }
            }
            else
            {
                res.render('instructorapplication', {
                    title: 'task manager',
                    data: sessions
                })
            }
        }
    }
    init()  
})

app.get('/enrollments', (req, res)=>{

    async function init()
    {
        if(sessions.user_id == undefined || sessions.user_id == '')
        {
            res.redirect('/')
        }
        else
        {
            let enrollments = []
            let result
            let all = await findMultiDoc('enrollments', "user_id", sessions.user_id)

            for(let enrollment of all)
            {
                result = await findDoc("courses", "_id", new ObjectId(enrollment.course_id))
                if(result)
                {
                    enrollments.push(result)
                }
            }
            res.render('enrollments', {
                title: 'task manager',
                data: sessions,
                courses: enrollments
            })
        }
    }
    init()
})


/* 
app.get('/enroll/:id', (req, res)=>{
    let data = req.params
    console.log(data)

    let doc = {
        user_id: sessions.user_id,
        course_id: data.id,
        payment_id: "123",
        date: "20/11/2023"
    }

    insertDoc("enrollments", doc)
    res.redirect('/home')
})


app.get('/coursePage', (req, res) => {
    
    res.render('coursePage', {
        title: 'task manager',
        data: sessions,
        course: cp,
        status: isPurchased
    })
})
 */


app.get('/courseCat/:category', (req, res)=>{
    let data = req.params
    console.log(data)

    req.flash('category', data.category)
    res.redirect("/courseCat")
})


app.get('/courseCat', (req, res) => {
    

    let data = req.flash('category')[0]
    console.log(data)
    res.render('courseCat', {
        title: 'eduversity',
        data: sessions,
        category: data
    })
})



//COURSE CREATION CODE!
app.post('/uploadd', upload.any(), (req, res) => {
    //console.log(req.body);
    //console.log(req.files);
    let files = req.files
    let allsec = []

    for(let i = 0; i < files.length; i++)
    {
        let row = []
        row.push(files[i])
        i++
        for(let j = i; j < files.length && files[i].fieldname != 'file'; j++)
        {
            row.push(files[j])
            i++
        }
        i--
        allsec.push(row)
    }
    //console.log(allsec);


    async function createCourse()
    {
        let data = req.body
        let instId = await findDoc("instructors", "user_id", sessions.user_id)

        result = validData(data, allsec)

        if(result == 'true')
        {
            let course = {
                _id: new ObjectId(),
                instructor_id: instId._id.toString(),
                instructor_name: sessions.user_name,//await findDoc("users", '_id', new ObjectId(instId.user_id)).firstname
                title: data.title,
                category: [],
                price: data.price,
                description: data.courseDescription,
                duration: 0,
                material: []
            }

            if(typeof(data.cat) == Array || typeof(data.cat) == typeof({}))
            {
                course.category = data.cat
            }
            else
            {
                course.category.push(data.cat)
            }
            
            let courseDuration = 0
            console.log(typeof(data.sectionTitle));
            if(typeof(data.sectionTitle) == Array || typeof(data.sectionTitle) == typeof({}))
            {
                
                console.log('section is an array');
                for(let i = 0; i < data.sectionTitle.length; i++)
                {
                    courseDuration += parseFloat(data.sectionduration[i])
                    course.material.push({
                        section_Title: data.sectionTitle[i],
                        section_Description: data.sectionDescription[i],
                        section_duration: data.sectionduration[i],
                        section_file_path: '',
                        section_assignment_paths: []
                    })
                }
                course.duration = courseDuration   
            }
            else {
                console.log(typeof(data.sectionTitle))
                console.log('section is not an array');
                course.duration = parseFloat(data.sectionduration)
                course.material.push({
                    section_Title: data.sectionTitle,
                    section_Description: data.sectionDescription,
                    section_duration: data.sectionduration,
                    section_file_path: '',
                    section_assignment_paths: []
                })
            }

            let assignmentnum = 0
            for(let i = 0; i < allsec.length; i++)
            {
                for(let j = 0; j < allsec[i].length; j++)
                {
                    if(allsec[i][j].fieldname == 'file')
                    {
                        course.material[i].section_file_path = "uploads/" + course._id + "/section" + (i) + "/content/" + allsec[i][j].originalname
                    }
                    else
                    {
                        assignmentnum++
                        course.material[i].section_assignment_paths.push("uploads/" + course._id + "/section" + (i) + "/assignments/" + j + path.extname(allsec[i][j].originalname)) 
                    }
                }
                course.material[i].section_assignment_num = assignmentnum
                assignmentnum = 0
            }


            
            await insertDoc('courses', course)
            courseDuration = 0
            
            try {
            // Get an array of files from the request
                const files = req.files;
                
                // Process each file
                processFiles(allsec, 'public/uploads/' + course._id);
                

                //res.status(201).send('Files uploaded and form data received successfully');
                res.redirect('/uploads')
            } catch (error) {
                console.error(error);
                res.status(500).send('Internal Server Error');
            } 
        }
        else
        {
            res.status(500).send(result);
        }
    }
    if(sessions.user_id == undefined || sessions.user_id == '')
    {
        res.json({res: 'not logged in!'})
    }
    else
    {
        createCourse()
    }
})


  function processFiles(files, destinationFolder) {
    // Create the destination folder if it doesn't exist
    
    if (!fs.existsSync(destinationFolder)) {
      fs.mkdirSync(destinationFolder);
    }
    let destinationPath
    for(let i = 0; i < files.length; i++)
    { 
        fs.mkdirSync(destinationFolder + "/section" + i);
        fs.mkdirSync(destinationFolder + "/section" + i + "/content/");
        fs.mkdirSync(destinationFolder + "/section" + i + "/assignments/");
        for(let j = 0; j < files[i].length; j++)
        {
            const { originalname, buffer } = files[i][j];

            if(files[i][j].fieldname == 'file')
            {
                destinationPath = path.join(destinationFolder + "/section" + i.toString() + "/content/", originalname);
            }
            else
            {
                destinationPath = path.join(destinationFolder + "/section" + i.toString() + "/assignments/", j.toString() + path.extname(files[i][j].originalname));
            }
            fs.writeFileSync(destinationPath, buffer);
        }
    }
  }



  function validData(data, files)
  {
    if(files.length == 0)
        return "missing files"

    
    files.forEach(section => {
        if(typeof(section) != Array || typeof(section) != Object)
        {
            return 'missing files'
        }
        if(section.length < 2)
        {
            return 'missing files'
        }
        if(section[0].fieldname != 'file')
        {
            return 'missing section file'
        }

        if(section[1].fieldname != 'assfile')
        {
            return 'missing assignment file'
        }

        section.forEach(file => {
            if(file.fieldname == 'file')
            {
                if(path.extname(file.originalname) != ".mp4")
                {
                    return 'section file extension is incorrect, please choose .mp4 files for section files only'
                }
            }
            else if(file.fieldname == 'assfile')
            {
                if(path.extname(file.originalname) != ".docx" || path.extname(file.originalname) != ".pdf" || path.extname(file.originalname) != ".txt")
                {
                    return 'assignment file extension is incorrect, please choose .docx/.pdf/.txt files for assignment files only'
                }
            }
        })
    })


    console.log(data);
    if(data.title == '' || data.cat == '' || data.courseDescription == '' || data.price == '')
    {
        return "missing course details"
    }
    else if(typeof(data.sectionTitle) == undefined || typeof(data.sectionDescription) == undefined || typeof(data.sectionduration) == undefined)
    {
        return "missing section details"
    }
    else if(data.sectionTitle == '' || data.sectionDescription == '' || data.sectionduration == '')
    {
        return "missing section details"
    }

    try{
        parseFloat(data.section_duration)
    }
    catch(error){
        return "error in duration input, please only use numbers"
    }

    return 'true'
  }

//________________________________________________________________________________

app.get('/createTask', (req, res)=>{
    res.render('createTask', {})
})

app.post('/addTask', (req, res) =>{
    const task = {
        "name": req.body.name,
        "describtion": req.body.describtion,
        "date": req.body.date,
        "state": "not done"
    }


    db.collection('users')
    .findOne({username: "fady"})
    .then(doc => {
        if(doc != null)
        {
            doc.tasks.push(task)
            db.collection('users')
            .updateOne({username: "fady"}, {$set: doc})
            .then(result => {
                res.status(200).json(result)
            })
            .catch(err=>{
                res.status(500).json({error: 'Could not update the document'})
            })
        }   
        else
            res.status(200).send("task not added")
        
    })
    .catch(err=>{
        res.status(500).json({error: 'Could not fetch the documents'})
    })
})


app.post('/removeTask', (req, res) =>{

    db.collection('users')
    .findOne({username: "fady"})
    .then(doc => {
        if(doc != null)
        {
            db.collection('users')
            .updateOne({username: "fady"}, {$pull: {tasks: {name: req.body.name}}})
            .then(result => {
                res.status(200).json(result)
            })
            .catch(err=>{
                res.status(500).json({error: 'Could not update the document'})
            })
        }   
        else
            res.status(200).send("task added")
        
    })
    .catch(err=>{
        res.status(500).json({error: 'Could not fetch the documents'})
    })
})


app.post('/changeStatus', (req, res) =>{

    let status
    if(req.body.st == "not done")
        status = "done"
    else
        status = "not done"

    db.collection('users')
    .findOne({username: "fady"})
    .then(doc => {
        if(doc != null)
        {
            
            db.collection('users')
            .updateOne({username: "fady", "tasks.name": "homeWork"}, {$set: {"tasks.$.state": status}})
            .then(result => {
                res.status(200).json(result)
            })
            .catch(err=>{
                res.status(500).json({error: 'Could not update the document'})
            })
        }   
        else
            res.status(200).send("task added")
        
    })
    .catch(err=>{
        res.status(500).json({error: 'Could not fetch the documents'})
    })
})