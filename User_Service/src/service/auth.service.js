const { ConflictError } = require('../utils/error');
const { prisma } = require('../config/prisma');
const bcrypt = require('bcrypt');
const { generateOTP } = require('../utils/otp');
const { sendOTPMail } = require('../utils/email');


const SendOTP = async (firstname, lastname, email, password) => {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        throw new ConflictError('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const meta = { firstname, lastname ,email, hashedPassword};
    const { otp, otpSessionId } = await generateOTP(meta);
    await sendOTPMail(email, otp); 
    // we are sending the OTP to the user's email synchronously here, but you might want to handle it asynchronously in a real-world application

    return otpSessionId;

};

module.exports = { SendOTP };