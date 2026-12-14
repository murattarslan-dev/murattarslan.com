/* JSON'dan model uretici: semayi cikarir, Dart / Kotlin / Swift model siniflari yazar. */
(function () {
  'use strict';
  var T = window.Tools, $ = T.$, el = T.el;

  /* --- Sema cikarimi --- */
  // Dugum turleri: {k:'obj', fields:{ad:{n:dugum, opt:bool}}, order:[]}, {k:'arr', item}, {k:'int', big}, {k:'double'},
  // {k:'bool'}, {k:'str'}, {k:'null'}, {k:'any'}, {k:'empty'} (bos dizi ogesi)
  function infer(v) {
    if (v === null) return { k: 'null' };
    if (Array.isArray(v)) {
      var item = { k: 'empty' };
      v.forEach(function (x) { item = merge(item, infer(x)); });
      // dizideki nesnelerde bazi alanlar eksikse null olabilir isaretle
      if (item.k === 'obj') {
        var objs = v.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); });
        item.order.forEach(function (f) {
          if (objs.some(function (o) { return !(f in o); })) item.fields[f].opt = true;
        });
      }
      return { k: 'arr', item: item };
    }
    switch (typeof v) {
      case 'object':
        var o = { k: 'obj', fields: {}, order: [] };
        Object.keys(v).forEach(function (key) {
          var n = infer(v[key]);
          o.fields[key] = { n: n, opt: n.k === 'null' };
          o.order.push(key);
        });
        return o;
      case 'number': return Number.isInteger(v) ? { k: 'int', big: Math.abs(v) > 2147483647 } : { k: 'double' };
      case 'boolean': return { k: 'bool' };
      default: return { k: 'str' };
    }
  }

  function merge(a, b) {
    if (a.k === 'empty') return b;
    if (b.k === 'empty') return a;
    if (a.k === 'null') return withNull(b);
    if (b.k === 'null') return withNull(a);
    if (a.k === b.k) {
      if (a.k === 'int') return { k: 'int', big: a.big || b.big, nullable: a.nullable || b.nullable };
      if (a.k === 'arr') return { k: 'arr', item: merge(a.item, b.item), nullable: a.nullable || b.nullable };
      if (a.k === 'obj') {
        var o = { k: 'obj', fields: {}, order: a.order.slice(), nullable: a.nullable || b.nullable };
        a.order.forEach(function (f) { o.fields[f] = { n: a.fields[f].n, opt: a.fields[f].opt }; });
        b.order.forEach(function (f) {
          if (o.fields[f]) o.fields[f] = { n: merge(o.fields[f].n, b.fields[f].n), opt: o.fields[f].opt || b.fields[f].opt };
          else { o.fields[f] = { n: b.fields[f].n, opt: true }; o.order.push(f); }
        });
        a.order.forEach(function (f) { if (!b.fields[f]) o.fields[f].opt = true; });
        return o;
      }
      return { k: a.k, nullable: a.nullable || b.nullable };
    }
    if ((a.k === 'int' && b.k === 'double') || (a.k === 'double' && b.k === 'int')) return { k: 'double', nullable: a.nullable || b.nullable };
    return { k: 'any' };
  }

  function withNull(n) { var c = Object.assign({}, n); c.nullable = true; return c; }

  /* --- Isimler --- */
  function words(s) { return String(s).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean); }
  function pascal(s) { var w = words(s); return w.length ? w.map(function (x) { return x[0].toUpperCase() + x.slice(1).toLowerCase(); }).join('') : 'Field'; }
  function camel(s) {
    var p = pascal(s);
    p = p[0].toLowerCase() + p.slice(1);
    if (/^[0-9]/.test(p)) p = 'f' + p;
    return p;
  }
  function snake(s) { return words(s).map(function (x) { return x.toLowerCase(); }).join('_'); }
  function singular(s) {
    if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
    if (/(ss|us)$/i.test(s)) return s;
    if (/s$/i.test(s) && s.length > 3) return s.slice(0, -1);
    return s + 'Item';
  }

  var RESERVED = {
    dart: ['class', 'default', 'new', 'switch', 'case', 'enum', 'extends', 'final', 'in', 'is', 'return', 'this', 'var', 'void', 'with', 'super', 'null', 'true', 'false', 'do', 'if', 'else', 'for', 'while', 'try', 'catch', 'throw', 'const', 'assert', 'continue', 'break'],
    kt: ['class', 'object', 'fun', 'val', 'var', 'when', 'in', 'is', 'as', 'typealias', 'interface', 'package', 'return', 'this', 'super', 'null', 'true', 'false', 'do', 'if', 'else', 'for', 'while', 'try', 'throw', 'break', 'continue'],
    swift: ['class', 'struct', 'enum', 'protocol', 'default', 'case', 'switch', 'func', 'var', 'let', 'in', 'is', 'as', 'return', 'self', 'super', 'nil', 'true', 'false', 'do', 'if', 'else', 'for', 'while', 'try', 'throw', 'import', 'extension', 'operator', 'repeat', 'where', 'guard', 'defer', 'init', 'internal', 'private', 'public', 'static', 'subscript', 'Type', 'description']
  };
  function safe(name, lang) {
    if (RESERVED[lang].indexOf(name) < 0) return name;
    return lang === 'swift' ? '`' + name + '`' : name + 'Value';
  }

  /* --- Siniflari topla --- */
  function collect(rootNode, rootName) {
    var classes = [], used = {};
    function uniq(n) { var b = n, i = 2; while (used[n]) n = b + i++; used[n] = true; return n; }
    function visit(node, name) {
      if (node.k === 'arr') return visit(node.item, singular(name));
      if (node.k !== 'obj') return;
      node.cls = uniq(pascal(name));
      classes.push(node);
      node.order.forEach(function (f) { visit(node.fields[f].n, f); });
    }
    visit(rootNode, rootName);
    return classes;
  }

  var warnings = [];
  function typeName(node, lang, kxMode) {
    switch (node.k) {
      case 'obj': return node.cls;
      case 'arr':
        var it = typeName(node.item, lang, kxMode);
        return lang === 'dart' ? 'List<' + it + '>' : lang === 'kt' ? 'List<' + it + '>' : '[' + it + ']';
      case 'int': return lang === 'dart' ? 'int' : lang === 'kt' ? (node.big ? 'Long' : 'Int') : 'Int';
      case 'double': return lang === 'dart' ? 'double' : 'Double';
      case 'bool': return lang === 'dart' ? 'bool' : lang === 'kt' ? 'Boolean' : 'Bool';
      case 'str': return 'String';
      default:
        warnings.push(node.k === 'empty' ? 'Boş bir dizinin öğe tipi çıkarılamadı.' : node.k === 'null' ? 'Yalnızca null değer alan bir alan var; tipi çıkarılamadı.' : 'Farklı tiplerde değer alan bir alan var.');
        return lang === 'dart' ? 'dynamic' : lang === 'kt' ? (kxMode ? 'JsonElement' : 'Any') : 'String';
    }
  }

  function isNullable(f, all) {
    return all || f.opt || f.n.nullable || f.n.k === 'null' || f.n.k === 'any' || f.n.k === 'empty';
  }

  /* --- Uretecler --- */
  function genDart(classes, root, freezed, all) {
    var file = snake(root.cls);
    var head = freezed
      ? "import 'package:freezed_annotation/freezed_annotation.dart';\n\npart '" + file + ".freezed.dart';\npart '" + file + ".g.dart';\n"
      : "import 'package:json_annotation/json_annotation.dart';\n\npart '" + file + ".g.dart';\n";
    var body = classes.map(function (c) {
      var fields = c.order.map(function (k) {
        var f = c.fields[k], name = safe(camel(k), 'dart'), t = typeName(f.n, 'dart'), nul = isNullable(f, all) && t !== 'dynamic';
        return { key: k, name: name, type: t + (nul ? '?' : ''), nul: nul || t === 'dynamic', renamed: name !== k };
      });
      if (freezed) {
        return '@freezed\nabstract class ' + c.cls + ' with _$' + c.cls + ' {\n  const factory ' + c.cls + '({\n' +
          fields.map(function (f) {
            return '    ' + (f.renamed ? "@JsonKey(name: '" + f.key + "') " : '') + (f.nul ? '' : 'required ') + f.type + ' ' + f.name + ',';
          }).join('\n') + '\n  }) = _' + c.cls + ';\n\n  factory ' + c.cls + '.fromJson(Map<String, dynamic> json) => _$' + c.cls + 'FromJson(json);\n}';
      }
      return '@JsonSerializable(explicitToJson: true)\nclass ' + c.cls + ' {\n' +
        fields.map(function (f) { return (f.renamed ? "  @JsonKey(name: '" + f.key + "')\n" : '') + '  final ' + f.type + ' ' + f.name + ';'; }).join('\n') +
        '\n\n  const ' + c.cls + '({' + fields.map(function (f) { return (f.nul ? '' : 'required ') + 'this.' + f.name; }).join(', ') + '});\n\n' +
        '  factory ' + c.cls + '.fromJson(Map<String, dynamic> json) => _$' + c.cls + 'FromJson(json);\n' +
        '  Map<String, dynamic> toJson() => _$' + c.cls + 'ToJson(this);\n}';
    });
    return { file: file + '.dart', code: head + '\n' + body.join('\n\n') + '\n' };
  }

  function genKotlin(classes, moshi, all) {
    var needsElement = false;
    var body = classes.map(function (c) {
      var lines = c.order.map(function (k) {
        var f = c.fields[k], name = safe(camel(k), 'kt'), t = typeName(f.n, 'kt', !moshi), nul = isNullable(f, all);
        if (t === 'JsonElement') needsElement = true;
        var ann = name !== k ? (moshi ? '@Json(name = "' + k + '") ' : '@SerialName("' + k + '") ') : '';
        return '    ' + ann + 'val ' + name + ': ' + t + (nul ? '? = null' : '') + ',';
      });
      return (moshi ? '@JsonClass(generateAdapter = true)\n' : '@Serializable\n') + 'data class ' + c.cls + '(\n' + lines.join('\n') + '\n)';
    });
    var imports = moshi
      ? 'import com.squareup.moshi.Json\nimport com.squareup.moshi.JsonClass\n'
      : 'import kotlinx.serialization.SerialName\nimport kotlinx.serialization.Serializable\n' + (needsElement ? 'import kotlinx.serialization.json.JsonElement\n' : '');
    return { file: classes[0].cls + '.kt', code: imports + '\n' + body.join('\n\n') + '\n' };
  }

  function genSwift(classes, all) {
    var body = classes.map(function (c) {
      var renamed = false;
      var props = c.order.map(function (k) {
        var f = c.fields[k], name = safe(camel(k), 'swift'), t = typeName(f.n, 'swift'), nul = isNullable(f, all);
        var bare = name.replace(/`/g, '');
        if (bare !== k) renamed = true;
        return { key: k, name: name, bare: bare, line: '    let ' + name + ': ' + t + (nul ? '?' : '') };
      });
      var s = 'struct ' + c.cls + ': Codable {\n' + props.map(function (p) { return p.line; }).join('\n');
      if (renamed) {
        s += '\n\n    enum CodingKeys: String, CodingKey {\n' + props.map(function (p) {
          return '        case ' + p.name + (p.bare !== p.key ? ' = "' + p.key + '"' : '');
        }).join('\n') + '\n    }';
      }
      return s + '\n}';
    });
    return { file: classes[0].cls + '.swift', code: 'import Foundation\n\n' + body.join('\n\n') + '\n' };
  }

  var LANGS = ['dart-js', 'dart-freezed', 'kt-kx', 'kt-moshi', 'swift'];

  /* Saf uretim: hata varsa Error firlatir */
  function generate(json, rootName, lang, all) {
    warnings = [];
    var data;
    try { data = typeof json === 'string' ? JSON.parse(json) : json; }
    catch (e) { throw new Error('JSON okunamadı: ' + e.message); }
    var node = infer(data);
    if (node.k === 'arr') node = node.item;
    if (!node || node.k !== 'obj') throw new Error('Kökte bir nesne ya da nesne dizisi olmalı.');
    var classes = collect(node, (rootName || '').trim() || 'Model'), r;
    if (lang === 'dart-js') r = genDart(classes, node, false, all);
    else if (lang === 'dart-freezed') r = genDart(classes, node, true, all);
    else if (lang === 'kt-kx') r = genKotlin(classes, false, all);
    else if (lang === 'kt-moshi') r = genKotlin(classes, true, all);
    else if (lang === 'swift') r = genSwift(classes, all);
    else throw new Error('Bilinmeyen dil: ' + lang);
    return { file: r.file, code: r.code, classes: classes.length,
             warnings: warnings.filter(function (w, i) { return warnings.indexOf(w) === i; }) };
  }

  function run() {
    var err = $('#err'), out = $('#out');
    err.hidden = true; out.textContent = '';
    var g;
    try { g = generate($('#json').value, $('#root').value, $('#lang').value, $('#allNullable').checked); }
    catch (e) { err.textContent = e.message; err.hidden = false; return; }
    var panel = el('div', { class: 'card tool-panel' }, [
      el('h3', { text: g.classes + ' sınıf üretildi' }),
      T.codeBlock(g.file, g.code)
    ]);
    g.warnings.forEach(function (w) { panel.appendChild(el('p', { class: 'tool-warn', text: w + ' İlgili alanları elle kontrol et.' })); });
    out.appendChild(panel);
  }

  T.agent({
    name: 'json_to_model',
    title: 'JSON\'dan model üretici',
    description: 'Örnek bir JSON yanıtından Dart (json_serializable ya da freezed), Kotlin (kotlinx.serialization ya da Moshi) veya Swift Codable model sınıfları üretir. Dosya adını, kodu ve elle kontrol edilmesi gereken alan uyarılarını döner.',
    inputSchema: {
      type: 'object',
      properties: {
        json: { type: 'string', description: 'Örnek JSON metni. Kökte nesne ya da nesne dizisi olmalı.' },
        language: { type: 'string', enum: LANGS, description: 'dart-js: json_serializable, dart-freezed: freezed, kt-kx: kotlinx.serialization, kt-moshi: Moshi, swift: Codable. Varsayılan dart-js.' },
        root_name: { type: 'string', description: 'Kök sınıfın adı. Varsayılan Model.' },
        all_nullable: { type: 'boolean', description: 'Tüm alanları nullable yap. Varsayılan false.' }
      },
      required: ['json']
    },
    run: function (i) { return generate(i.json, i.root_name, i.language || 'dart-js', !!i.all_nullable); }
  });

  var timer;
  ['#json', '#root'].forEach(function (s) { $(s).addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 200); }); });
  $('#lang').addEventListener('change', run);
  $('#allNullable').addEventListener('change', run);
  run();
})();
