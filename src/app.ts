import express from 'express';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';

export const app = express();

app.use(express.json());
app.use('/api/v1', routes);

app.get('/', (req,res) => {
return res.send(`
    <div style="display: flex; flex-direction: column; align-items: center">
        <h1> Jay Shree Krishna🙏</h1>
        <p>Welcome to DeepL Tool</p>
    </div>
    `
    )
})
app.use(errorMiddleware);
