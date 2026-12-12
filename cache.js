import { LRUCache } from 'lru-cache';

const options = {
  // max number of items to store
  max: 500,

  // how long to live in ms
  ttl: 1000 * 60 * 5,
}

const cache = new LRUCache(options);

export default cache;