import { Router } from "express";
import { translateJSONStream, translateJSONToJSON, translateSentence } from "../controllers/translate.controller";

const router = Router();



router.post("/sentence", translateSentence);
router.post("/json-to-json", translateJSONToJSON);
router.post("/stream", translateJSONStream);

export default router;
