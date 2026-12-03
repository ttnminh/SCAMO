import demos from '../data/demo-scenarios-dec03.json';
import model from '../artifacts/screening-model.json';
import replay from '../data/public-replay.json';
import { Review } from '../client/review.mjs';
import { mountEditor } from '../client/editor.mjs';
import { assess } from './transport.mjs';

mountEditor(document.querySelector('#editor'), new Review(model, assess), [...replay.fixtures, ...demos.fixtures]);
