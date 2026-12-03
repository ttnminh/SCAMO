import { execFileSync } from 'node:child_process';
process.loadEnvFile('.env');
const key=process.env.DEEPSEEK_API_KEY || process.env.DSH;
if (!key) throw Error('Missing DeepSeek key in local .env');
// Stdin only: never print the value or put it in shell arguments/client bundles.
execFileSync('npx',['wrangler','secret','put','DEEPSEEK_API_KEY','--name','scamo'],{input:key+'\n',stdio:['pipe','inherit','inherit']});
