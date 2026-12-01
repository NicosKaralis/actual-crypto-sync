# Authentication

actual-crypto-sync logs in to your Actual server to download and change your budget. This page tells you which login method to use, how to get its secret, and how to fix login errors.

This page describes the logins of Actual server **26.12.0**. The tool follows each new Actual version with a patch release. When a new server version changes how logins work, this page changes too.

The config sets exactly one method under `actual.auth`, always as a `${VAR}` reference:

```yaml
actual:
  auth:
    api_key: ${ACTUAL_API_KEY}
    # session: ${ACTUAL_SESSION_TOKEN}
    # password: ${ACTUAL_PASSWORD}
```

## Which method to use

| Your server                                    | Method                                                               |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| Actual server 26.12.0 or later                 | `api_key`. This is the recommended method.                           |
| An older server, one user, password login      | `password`, or `session` to keep the password out of your scheduler. |
| An older server, OpenID, or more than one user | `session`, with a dedicated user for the tool.                       |

Use `api_key` when your server has API keys. A key opens only the budgets that you created it for. You can revoke the key, and no login changes.

`encryption_password` is not a login method. It decrypts a budget with end-to-end encryption, after the login. See [docs/configuration.md](configuration.md#encryption_password).

## `api_key`

Actual server 26.12.0 is the first version with API keys. An older server does not know them and refuses them.

1. In Actual, open the settings and create an API key for the budget that the tool syncs.
2. Copy the key. Actual shows it one time only.
3. Store the key as a secret, for example in a Kubernetes Secret or an env file. Set `auth.api_key: ${ACTUAL_API_KEY}`.

A key starts with `actual_` and has 43 more characters. A key opens only the budgets that you created it for. It has the access of the user that created it. It stops working when you revoke it, or when its user loses access to the budget.

On a server with more than one user, create the key as a dedicated user for the tool. Share only the budget that the tool syncs with that user.

## `password`

`password` is the server password. With it, the tool logs in as the original owner of the server.

- It works on a server with password login.
- It works on a server that moved from password login to OpenID, unless `ACTUAL_ALLOWED_LOGIN_METHODS` does not include `password`.
- It does not work on a server that started with OpenID. That server has no original owner.
- `ACTUAL_OPENID_ENFORCE` alone does not turn it off. That setting only hides password login on the login page.

The owner can see all the budgets on the server. On a server with more than one user, use `session` with a dedicated user.

## `session`

A session token comes from a normal login, with a password or with OpenID. The server accepts it in the same way for both. With a session token, the tool has the access of the user that logged in.

Use a **dedicated user** for the tool. Then:

- The tool can only see the budgets that you share with that user.
- You can disable that user without a change to your own login.
- When you log out of your own sessions, the tool continues to work.

### Get a session token with OpenID

These steps use [Authentik](https://goauthentik.io) as the example. Other OpenID providers work in the same way.

1. **Create a user for the tool at your OpenID provider.** In Authentik, create the user and give it access to the application that you use for Actual.
2. **Add the user in Actual.** Open the user directory in Actual and add the user. An OpenID login fails for a user that is not in the user directory.
3. **Share the budget with the user.** Share only the budget that the tool syncs.
4. **Log in as the user one time.** Use a private browser window, so that your own session does not change.
5. **Copy the token.** Use one of these two ways:
   - At the end of the login, the server sends the browser to `/openid-cb?token=...`. Copy the token from the address bar, or from the network tab of the developer tools.
   - Open the developer tools, then **Application**, then **IndexedDB**, then `actual`, then `asyncStorage`. The token is the value of the key `user-token`.
6. **Close the window. Do not log out.** A log out deletes the session, and the token stops working.
7. **Store the token as a secret**, for example in a Kubernetes Secret or an env file. Set `auth.session: ${ACTUAL_SESSION_TOKEN}`.

### Get a session token with a password

On a server with password login, this request returns a session token:

```sh
curl -X POST https://actual.example.com/account/login \
  -H 'content-type: application/json' \
  -d '{"loginMethod":"password","password":"..."}'
```

The answer is `{"status":"ok","data":{"token":"..."}}`. Store the value of `token` as a secret.

### When does the token expire

The server setting `ACTUAL_TOKEN_EXPIRATION` sets when the sessions expire. **It applies to all users of the server**, not only to the tool.

| `ACTUAL_TOKEN_EXPIRATION` | What happens                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `never` (the default)     | Sessions do not expire.                                                                                            |
| `openid-provider`         | An OpenID session ends when the token of the provider ends, usually after some hours. This does not suit the tool. |
| A number                  | Seconds for OpenID sessions, but minutes for password sessions.                                                    |

With `never`, the session of the tool does not expire. But the sessions of all other users on the server do not expire either. Each server admin must decide if that is acceptable.

The token also stops working when:

- The user logs out.
- The user is disabled or deleted.
- OpenID is turned on or off on the server. This ends all sessions.
- The password changes. This ends all password sessions.

To replace the token, log in again and update the secret. To stop the tool, disable its user in Actual.

## Security notes

- A session token or an API key has the access of its user. Share only the budget that the tool syncs with the dedicated user.
- A dedicated user has its own entry in the user directory, and you can disable it alone. Do not use your own token: it gives the tool access to all your budgets, and your next log out stops the tool.
- Do not keep password login on next to OpenID only for the tool. The password logs in as the owner, who can see all the budgets.
- The tool never writes a password, a token or a key in its logs, traces or errors.

## Troubleshooting

The login errors and the budget-not-found error end with `(docs/authentication.md)`. Search this page for the start of the message.

| Error                                                                                                           | Cause and fix                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `can't reach the Actual server at <url>`                                                                        | The tool cannot connect to `actual.server_url`. Check the URL, and that the tool can reach the server from where it runs.             |
| `session token rejected or expired; log in again and replace it`                                                | The session ended: a log out, a disabled user, an expiry, or OpenID turned on or off. Get a new token and update the secret.          |
| `password rejected`                                                                                             | The server password is wrong.                                                                                                         |
| `password login isn't available on this server (it may use OpenID only); use auth.session`                      | The server started with OpenID, or `ACTUAL_ALLOWED_LOGIN_METHODS` does not include `password`. Use `session`.                         |
| `API key rejected; it may be revoked, or the server may be older than 26.12.0, the first version with API keys` | Someone revoked the key, or its user lost access to the budget. Create a new key. Or the server is older than 26.12.0: use `session`. |
| `login failed (<code>)`                                                                                         | Another login error. The code comes from the server.                                                                                  |
| `budget <sync id> not found or not shared with this user`                                                       | Check `actual.sync_id`. With a dedicated user, share the budget with that user.                                                       |
| `budget <sync id> not found, or the API key was not created for it`                                             | Check `actual.sync_id`. Check that you created the API key for this budget. If not, create a new key for it.                          |
| `can't download budget <sync id> (<code>)`                                                                      | The download failed. For an encrypted budget, check `encryption_password`.                                                            |
| `can't use the data directory <dir> (<code>); set ACTUAL_DATA_DIR to a writable directory`                      | The tool cannot write its copy of the budget. Mount a writable volume, or set `ACTUAL_DATA_DIR`.                                      |

The config check finds these errors before the login:

| Error                                                                                          | Fix                                                                           |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `actual.auth: set one of session, password, api_key`                                           | Add one method.                                                               |
| `actual.auth: set only one of session, password, api_key; found ...`                           | Remove all methods but one.                                                   |
| `actual.auth.<method>: use ${VAR}, never the secret itself`                                    | Put the secret in an environment variable, and write `${NAME}` in the config. |
| `actual.auth.<method>: empty; set it to a ${VAR} reference, e.g. ...`                          | Write a `${VAR}` reference after the key.                                     |
| `actual.auth.<method>: environment variable NAME is not set`                                   | Set the variable for the tool.                                                |
| `actual.auth.<method>: ${NAME} is empty`                                                       | The variable is set, but it has no value.                                     |
| `actual.auth.session: ${NAME} looks like an Actual API key; set it as auth.api_key`            | Move the reference from `session` to `api_key`.                               |
| `actual.auth.api_key: ${NAME} doesn't look like an Actual API key (actual_ and 43 characters)` | Check that the variable holds an API key, not a session token.                |
