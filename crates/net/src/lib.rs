/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          AĞ PROTOKOLÜ                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use yuvarlama_runtime::ClientCommand;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Envelope {
    pub source: String,
    pub seq: u64,
    pub command: ClientCommand,
}

pub trait Transport: Send + Sync {
    fn submit(&self, envelope: Envelope);
    fn history(&self) -> Vec<Envelope>;
}

#[derive(Default)]
pub struct LocalTransport {
    history: Mutex<Vec<Envelope>>,
}

impl Transport for LocalTransport {
    fn submit(&self, envelope: Envelope) {
        if let Ok(mut entries) = self.history.lock() {
            entries.push(envelope);
        }
    }

    fn history(&self) -> Vec<Envelope> {
        self.history.lock().map(|entries| entries.clone()).unwrap_or_default()
    }
}
