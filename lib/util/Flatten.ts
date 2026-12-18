import { JSONObject } from "../types/JSONObject";

/**
 * Flatten an object transform:
 * {
 *  title: "kuzzle",
 *  info : {
 *    tag: "news"
 *  }
 * }
 *
 * Into an object like:
 * {
 *  title: "kuzzle",
 *  info.tag: news
 * }
 *
 * Like in Elasticsearch, the fields of the objects held by an array are also
 * listed under the path of the array:
 * {
 *  groups: [{ path: "a" }, { path: "a.b" }]
 * }
 *
 * also gives:
 * {
 *  groups.path: ["a", "a.b"]
 * }
 *
 * @param {Object} target the object we have to flatten
 * @returns {Object} the flattened object
 */
export function flattenObject(target: JSONObject): JSONObject {
  const output = {};

  flattenStep(output, target);

  return output;
}

const isObject = (value: unknown): value is JSONObject =>
  Object.prototype.toString.call(value) === "[object Object]";

function flattenStep(
  output: JSONObject,
  object: JSONObject,
  prev: string = null,
): void {
  const keys = Object.keys(object);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = object[key];
    const newKey = prev ? prev + "." + key : key;

    if (isObject(value)) {
      output[newKey] = value;
      flattenStep(output, value, newKey);
    } else if (Array.isArray(value)) {
      flattenArrayObjects(output, value, newKey);
    }

    output[newKey] = value;
  }
}

/**
 * Lists the values of the fields of the objects held by an array, under the
 * path of the array. A field holding an array adds its values to the list.
 */
function flattenArrayObjects(
  output: JSONObject,
  array: unknown[],
  prev: string,
): void {
  const fields: JSONObject = {};

  for (const element of array) {
    if (!isObject(element)) {
      continue;
    }

    const flattened = flattenObject(element);

    for (const field of Object.keys(flattened)) {
      const values = (fields[field] ??= []);
      const value = flattened[field];

      if (Array.isArray(value)) {
        values.push(...value);
      } else {
        values.push(value);
      }
    }
  }

  for (const field of Object.keys(fields)) {
    output[prev + "." + field] = fields[field];
  }
}
