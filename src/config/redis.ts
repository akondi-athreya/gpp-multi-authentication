import { createClient } from 'redis';

export const client = createClient();

client.on('error', err => console.log('Redis Client Error', err));

client.connect()
    .then(() => {
        console.log('Connected to Redis');
    })
    .catch((err) => {
        console.error('Error connecting to Redis:', err);
    });