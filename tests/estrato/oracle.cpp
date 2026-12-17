// Oráculo: alimenta la consola real del firmware con stdin y escribe sus respuestas en stdout.
#include <stdio.h>
#include <string.h>
#include "config.h"
#include "console.h"
#include "storage.h"
using namespace cfg;
struct OutPort : Port {
  void print(const char *s) override { fputs(s, stdout); }
  void printP(const char *s) override { print(s); }
  void newline() override { fputs("\n", stdout); }
  void apply(const Config &) override {}
};
struct MemStore : Store {
  uint8_t mem[1024];
  MemStore() { memset(mem, 0xFF, sizeof(mem)); }
  uint8_t read(uint16_t a) override { return mem[a & 1023]; }
  void write(uint16_t a, uint8_t b) override { mem[a & 1023] = b; }
};
int main() {
  Config live; MemStore store; storage::saveFactory(store, live);
  OutPort port; Console console(live, port, store);
  int c; uint32_t t = 0;
  while ((c = getchar()) != EOF) console.feed((char)c, t);
  return 0;
}
