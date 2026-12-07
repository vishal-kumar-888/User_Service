const { prisma } = require('../config/prisma');
const bcrypt = require('bcrypt');
const { generateOTPandStoreOtp, verifyOTP } = require('../utils/otp');
const { sendOTPMail,verifyOTPMail } = require('../utils/email');
const { config } = require('../config/index');
const { ConflictError, BadRequestError } = require('../utils/error');


const SendOTP = async (firstname, lastname, email, password) => {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        throw new ConflictError('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const meta = { firstname, lastname ,email, hashedPassword};
    const { otp, otpSessionId } = await generateOTPandStoreOtp(meta);
    await sendOTPMail(email, otp);
    // we are sending the OTP to the user's email synchronously here, but you might want to handle it asynchronously in a real-world application

    return otpSessionId;

};

const VerifyOTP = async (otp, otpSessionId) => {
    const meta = await verifyOTP(otp, otpSessionId);

    if (meta === null) {
        throw new BadRequestError(
            "Invalid or expired OTP",
            "OTP_INVALID"
        );
    }

    const user = await prisma.user.create({
        data: {
            firstName: meta.firstname,
            lastName: meta.lastname,
            email: meta.email,
            password: meta.hashedPassword,
            emailVerified: true
        }
    });

    await verifyOTPMail(meta.email);

    return user;
};
module.exports = { SendOTP ,VerifyOTP};