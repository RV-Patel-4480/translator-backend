import { Response } from "express";

const messages: Record<string | number, string> = {
    1: "Something went wrong",
    2: "Internal server error",
    3: "Unauthorized",
    4: "User is blocked",
    5: "Invalid or expired token",
    6: "Tenant ID missing in request",
    7: "User does not have access to this tenant",
    8: "Failed to resolve tenant",
    9: "Forbidden",
    10: "Validation failed",

    // sentense
    100: "Translation successful",
    101: "Translation failed",
};

const getMessage = (code: string | number): string =>
    typeof code === "string" ? code : messages[code] || messages[1];


export const successResponse = (
    res: Response,
    messageCode: string | number,
    data: any = null,
    status = 200
) => {
    return res.status(status).json({
        success: true,
        message: getMessage(messageCode),
        data
    });
};

export const errorResponse = (
    res: Response,
    messageCode: string | number,
    status = 422,
    errors?: any
) => {
    return res.status(status).json({
        success: false,
        message: getMessage(messageCode),
        ...(errors && { errors }),
    });
};
