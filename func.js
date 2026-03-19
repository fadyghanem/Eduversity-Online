
function validateDetails(username, password, email, confirmPassword, firstname, lastname)
{
    var regexPattern = /^[a-zA-Z0-9]+$/;
    var regexNamePattern = /^[a-zA-Z]+$/;
    var regexEmailPattern = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;

    if(username && password && regexPattern.test(username) && 
    regexPattern.test(password))
    {
        if(email && confirmPassword && firstname && lastname)
        {
            if(regexEmailPattern.test(email) && 
            regexPattern.test(confirmPassword) && 
            regexNamePattern.test(firstname) && 
            regexNamePattern.test(lastname))
            {
                return true
            }
            else
                return false
        }

        else if(email || confirmPassword || firstname || lastname)
            return false

        
        return true;
    }
    else
    {
        return false;
    }
}   


function valpass(password)
{
    var regexPattern = /^[a-zA-Z0-9]+$/;
    console.log(password);
    return regexPattern.test(password)
}

module.exports = {validateDetails, valpass}