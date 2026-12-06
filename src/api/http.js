/**
 * Soup 3 JSON transport with a bounded timeout and one retry for transient
 * failures. The fetch face is injected so tests need no network.
 */
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';

import { HttpError, NetworkError } from './errors.js';

export const DEFAULT_TIMEOUT_SECONDS = 10;

/**
 * Perform a GET and return parsed JSON.
 *
 * @param {object} options
 * @param {string} options.url
 * @param {Soup.Session} [options.session]
 * @param {number} [options.timeout]
 * @param {number} [options.retries]
 */
export async function fetchJson({ url, session, timeout, retries = 1 }) {
    const activeSession =
        session ?? new Soup.Session({ timeout: timeout ?? DEFAULT_TIMEOUT_SECONDS });
    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {
        let bytes;
        try {
            bytes = await send(activeSession, url);
        } catch (error) {
            lastError = error;
            if (attempt < retries) continue;
            throw error;
        }

        try {
            return JSON.parse(new TextDecoder().decode(bytes.toArray()));
        } catch (error) {
            throw new NetworkError(`Invalid JSON from ${hostOf(url)}.`, { cause: error });
        }
    }

    throw lastError instanceof Error
        ? lastError
        : new NetworkError(`Could not reach ${hostOf(url)}.`);
}

async function send(session, url) {
    const message = Soup.Message.new('GET', url);
    if (message === null) throw new NetworkError(`Invalid request URL: ${url}.`);

    let bytes;
    try {
        bytes = await new Promise((resolve, reject) => {
            session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, null, (self, result) => {
                try {
                    resolve(self.send_and_read_finish(result));
                } catch (error) {
                    reject(
                        new NetworkError(`Could not reach ${hostOf(url)}. Check your connection.`, {
                            cause: error,
                        }),
                    );
                }
            });
        });
    } catch (error) {
        throw error instanceof NetworkError
            ? error
            : new NetworkError(`Could not reach ${hostOf(url)}.`, { cause: error });
    }

    const status = message.get_status();
    if (status !== Soup.Status.OK) throw new HttpError(hostOf(url), status);

    return bytes;
}

function hostOf(url) {
    try {
        return new URL(url).host;
    } catch {
        return url;
    }
}
