from PIL import Image
D = 'test-results/audit/'
W = Image.new('RGB', (1800, 1120), 'white')
for i, f in enumerate(['panel-Filters', 'panel-Pivot', 'panel-Columns', 'panel-menu']):
    W.paste(Image.open(f'{D}{f}.png').crop((0, 0, 900, 560)), ((i % 2) * 900, (i // 2) * 560))
W.save(D + 'sheet.png')
W = Image.new('RGB', (1840, 800), 'white')
W.paste(Image.open(D + 'grouped.png').resize((1300, 776)), (0, 0)); W.paste(Image.open(D + 'phone.png'), (1330, 0))
W.save(D + 'sheet2.png')
